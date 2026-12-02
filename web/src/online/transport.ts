/**
 * A transport moves opaque envelopes between devices in a room.
 *  - SupabaseTransport: Supabase Realtime *broadcast* (no database tables).
 *  - LocalTransport:    BroadcastChannel between tabs of one browser
 *                       (handy for development and automated tests).
 */

export interface Envelope {
  /** sender's player id */
  f: string;
  /** JSON body (signed as-is) */
  b: string;
  /** signature, base64url */
  s: string;
}

export type TransportStatus = 'connected' | 'error' | 'closed';

export interface Transport {
  open(room: string, onMessage: (env: Envelope) => void, onStatus: (s: TransportStatus) => void): Promise<void>;
  send(env: Envelope): void;
  close(): void;
  /** the page is visible again: repair the connection if it was dropped */
  wake?(force?: boolean): void;
}

const env = import.meta.env;
const SUPABASE_URL = (env.VITE_SUPABASE_URL as string | undefined)?.trim();
const SUPABASE_KEY = (env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const onlineAvailable = (): boolean =>
  useLocalTransport() || (!!SUPABASE_URL && !!SUPABASE_KEY && /^https:\/\//.test(SUPABASE_URL));

/** `?transport=local` (or a dev build without Supabase) uses tabs-only rooms. */
function useLocalTransport(): boolean {
  if (typeof location === 'undefined') return false;
  if (new URLSearchParams(location.search).get('transport') === 'local') return true;
  return import.meta.env.DEV && !SUPABASE_URL;
}

export function createTransport(): Transport {
  return useLocalTransport() ? new LocalTransport() : new SupabaseTransport();
}

class LocalTransport implements Transport {
  private ch: BroadcastChannel | null = null;
  async open(room: string, onMessage: (env: Envelope) => void, onStatus: (s: TransportStatus) => void) {
    this.ch = new BroadcastChannel(`pp-room-${room}`);
    this.ch.onmessage = (e) => onMessage(e.data as Envelope);
    onStatus('connected');
  }
  send(env: Envelope) {
    this.ch?.postMessage(env);
  }
  close() {
    this.ch?.close();
    this.ch = null;
  }
}

class SupabaseTransport implements Transport {
  private channel: import('@supabase/supabase-js').RealtimeChannel | null = null;
  private client: import('@supabase/supabase-js').SupabaseClient | null = null;
  private room = '';
  private onMessage: (env: Envelope) => void = () => undefined;
  private onStatus: (s: TransportStatus) => void = () => undefined;
  private ready = false;
  private closed = false;
  private retry: ReturnType<typeof setTimeout> | null = null;
  private tries = 0;

  async open(room: string, onMessage: (env: Envelope) => void, onStatus: (s: TransportStatus) => void) {
    // Loaded on demand so pass-the-phone players never download it.
    const { createClient } = await import('@supabase/supabase-js');
    this.room = room;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.client = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
    // the first connection must work; later drops (phone locked, app in the background,
    // network switch) are repaired quietly instead of ending the room
    const ok = await this.join(10000);
    if (!ok) {
      onStatus('error');
      throw new Error('connect');
    }
    this.ready = true;
    onStatus('connected');
  }

  /** Subscribe a fresh channel. Resolves true once joined. */
  private join(timeoutMs: number): Promise<boolean> {
    const client = this.client;
    if (!client || this.closed) return Promise.resolve(false);
    if (this.channel) void client.removeChannel(this.channel);
    const channel = client.channel(`pp2-room-${this.room}`, {
      config: { broadcast: { self: false, ack: false } },
    });
    this.channel = channel;
    channel.on('broadcast', { event: 'm' }, ({ payload }) => this.onMessage(payload as Envelope));
    return new Promise<boolean>((resolve) => {
      let done = false;
      const finish = (v: boolean) => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(v);
        }
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      channel.subscribe((status) => {
        if (this.channel !== channel || this.closed) return finish(false);
        if (status === 'SUBSCRIBED') {
          this.tries = 0;
          finish(true);
          // back after a drop: let the room catch up at once
          if (this.ready) this.onStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          finish(false);
          // dropped after being connected: try again
          this.scheduleRejoin();
        }
      });
    });
  }

  private scheduleRejoin(delay?: number) {
    if (this.closed || this.retry) return;
    const wait = delay ?? Math.min(8000, 500 * 2 ** this.tries++);
    this.retry = setTimeout(() => {
      this.retry = null;
      void this.join(10000).then((ok) => {
        if (!ok) this.scheduleRejoin();
      });
    }, wait);
  }

  /**
   * Back from the background. After a real pause the socket may look joined
   * but be dead (phones cut it silently), so then we always rejoin.
   */
  wake(force = false) {
    if (this.closed || !this.channel || !this.ready) return;
    if (force || this.channel.state !== 'joined') {
      if (this.retry) clearTimeout(this.retry);
      this.retry = null;
      this.tries = 0;
      this.scheduleRejoin(0);
    }
  }

  send(env: Envelope) {
    void this.channel?.send({ type: 'broadcast', event: 'm', payload: env });
  }

  close() {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    if (this.channel && this.client) void this.client.removeChannel(this.channel);
    this.channel = null;
    this.client = null;
  }
}
