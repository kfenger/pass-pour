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

  async open(room: string, onMessage: (env: Envelope) => void, onStatus: (s: TransportStatus) => void) {
    // Loaded on demand so pass-the-phone players never download it.
    const { createClient } = await import('@supabase/supabase-js');
    this.client = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
    const channel = this.client.channel(`pp2-room-${room}`, {
      config: { broadcast: { self: false, ack: false } },
    });
    this.channel = channel;
    channel.on('broadcast', { event: 'm' }, ({ payload }) => onMessage(payload as Envelope));
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 10000);
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timer);
          onStatus('connected');
          resolve();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timer);
          onStatus('error');
          reject(new Error(status));
        } else if (status === 'CLOSED') {
          onStatus('closed');
        }
      });
    });
  }

  send(env: Envelope) {
    void this.channel?.send({ type: 'broadcast', event: 'm', payload: env });
  }

  close() {
    if (this.channel && this.client) void this.client.removeChannel(this.channel);
    this.channel = null;
    this.client = null;
  }
}
