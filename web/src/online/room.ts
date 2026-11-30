import type { Level } from '../content/types';
import type { Card, DrinkMode, Lang, ModeId, Player } from '../game/types';
import { drawCard, newDeck, resolveTruthOrDare, type DrawCtx } from '../game/engine';
import { PACKS, STRINGS } from '../i18n';
import { MODES, PLAYER_COLORS } from '../game/modes';
import { MAX_CUSTOM, cleanCard, cleanName } from '../sanitize';
import { validCard } from '../store';
import { cryptoRng, randInt } from '../game/random';
import { HOST, MINI_OF, applyMini, initMini, validAction, validMiniPub, type Drink, type MiniAction, type MiniPub, type MiniState } from '../game/minigames';
import { type Identity, type PublicJwk, createIdentity, fingerprint, isPublicJwk, sameKey, sign, verify } from './signing';
import { type Envelope, type Transport, createTransport } from './transport';

export const MAX_ROOM_PLAYERS = 16;
// Heartbeats are kept slow: every message is fanned out to all players and
// counts towards the Supabase Realtime message quota. Real changes (new card,
// votes, joins) are still sent immediately.
const HEARTBEAT_MS = 15000;
const PLAYER_TIMEOUT_MS = 50000;
const HOST_SLOW_MS = 35000;
const HOST_GONE_MS = 120000;
const JOIN_TIMEOUT_MS = 9000;
const MAX_SKEW_MS = 10 * 60 * 1000;

export type Member = Player;

export interface RoomState {
  v: 1;
  seq: number;
  code: string;
  hostId: string;
  hostKey: PublicJwk;
  phase: 'lobby' | 'playing';
  locked: boolean;
  mode: ModeId;
  level: Level;
  drink: DrinkMode;
  lang: Lang;
  players: Member[];
  card: Card | null;
  cardNo: number;
  /** player who must choose truth or dare */
  turnId: string | null;
  /** voter id → choice ("a" | "b" | player id) */
  votes: Record<string, string>;
  revealed: boolean;
  scores: Record<string, number>;
  customCount: number;
  rules: string[];
  /** table game (Three Man, Ride the Bus, …) — public part only */
  mini: MiniPub | null;
  /** who has to drink right now (shown big on their own phone) */
  alerts: RoomAlert[];
}

export interface RoomAlert {
  seq: number;
  id: string;
  n: number;
  chug: boolean;
}

export type RoomError = 'notFound' | 'kicked' | 'hostLeft' | 'locked' | 'full' | 'connection';

type Body =
  | { t: 'hello'; room: string; ts: number; name: string; color: number; key: PublicJwk }
  | { t: 'state'; room: string; ts: number; state: RoomState }
  | { t: 'vote'; room: string; ts: number; cardNo: number; choice: string }
  | { t: 'td'; room: string; ts: number; cardNo: number; choice: 'truth' | 'dare' }
  | { t: 'card'; room: string; ts: number; text: string }
  | { t: 'bye'; room: string; ts: number }
  | { t: 'deny'; room: string; ts: number; to: string; reason: 'locked' | 'full' | 'kicked' }
  | { t: 'closed'; room: string; ts: number }
  | { t: 'act'; room: string; ts: number; action: MiniAction };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Outgoing = DistributiveOmit<Body, 'room' | 'ts'>;

export interface RoomOptions {
  code: string;
  me: Member;
  role: 'host' | 'guest';
  /** host key fingerprint from an invite link (pins the host for guests) */
  hostPin?: string;
  /** host: initial settings */
  settings?: { level: Level; drink: DrinkMode; lang: Lang };
  transport?: Transport;
}

export interface RoomSnapshot {
  state: RoomState | null;
  error: RoomError | null;
  connecting: boolean;
  hostSlow: boolean;
  myId: string;
  isHost: boolean;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const MODE_IDS = new Set(MODES.map((m) => m.id));

/** Strictly validate a state object received from the network. */
export function validState(v: unknown, code: string): RoomState | null {
  if (!isObj(v) || v.v !== 1 || v.code !== code) return null;
  if (typeof v.seq !== 'number' || typeof v.hostId !== 'string' || !isPublicJwk(v.hostKey)) return null;
  if (v.phase !== 'lobby' && v.phase !== 'playing') return null;
  if (typeof v.mode !== 'string' || !MODE_IDS.has(v.mode as ModeId)) return null;
  if (v.level !== 1 && v.level !== 2 && v.level !== 3) return null;
  if (v.drink !== 'sips' && v.drink !== 'points') return null;
  if (v.lang !== 'en' && v.lang !== 'no') return null;
  if (!Array.isArray(v.players) || v.players.length > MAX_ROOM_PLAYERS) return null;
  const players: Member[] = [];
  for (const p of v.players) {
    if (!isObj(p) || typeof p.id !== 'string' || p.id.length > 64) return null;
    const name = cleanName(p.name);
    if (!name) return null;
    const color = typeof p.color === 'number' ? Math.abs(Math.floor(p.color)) % PLAYER_COLORS.length : 0;
    players.push({ id: p.id, name, color });
  }
  const mini = v.mini === null || v.mini === undefined ? null : validMiniPub(v.mini);
  if (v.mini && !mini) return null;
  const alerts: RoomAlert[] = [];
  if (Array.isArray(v.alerts)) {
    for (const a of v.alerts.slice(-12)) {
      if (isObj(a) && typeof a.seq === 'number' && typeof a.id === 'string' && a.id.length <= 64 && typeof a.n === 'number' && a.n >= 0 && a.n <= 20) {
        alerts.push({ seq: a.seq, id: a.id, n: Math.floor(a.n), chug: a.chug === true });
      }
    }
  }
  const card = v.card === null ? null : validCard(v.card);
  if (v.card !== null && !card) return null;
  const votes: Record<string, string> = {};
  if (isObj(v.votes)) for (const [k, c] of Object.entries(v.votes)) if (typeof c === 'string' && c.length <= 64) votes[k.slice(0, 64)] = c;
  const scores: Record<string, number> = {};
  if (isObj(v.scores)) for (const [k, n] of Object.entries(v.scores)) if (typeof n === 'number' && n >= 0 && n < 1e6) scores[k.slice(0, 64)] = Math.floor(n);
  return {
    v: 1,
    seq: v.seq,
    code,
    hostId: v.hostId,
    hostKey: v.hostKey,
    phase: v.phase,
    locked: v.locked === true,
    mode: v.mode as ModeId,
    level: v.level,
    drink: v.drink,
    lang: v.lang,
    players,
    card,
    cardNo: typeof v.cardNo === 'number' ? v.cardNo : 0,
    turnId: typeof v.turnId === 'string' ? v.turnId.slice(0, 64) : null,
    votes,
    revealed: v.revealed === true,
    scores,
    customCount: typeof v.customCount === 'number' ? Math.max(0, Math.floor(v.customCount)) : 0,
    rules: Array.isArray(v.rules) ? v.rules.filter((r): r is string => typeof r === 'string').slice(-3).map((r) => r.slice(0, 300)) : [],
    mini,
    alerts,
  };
}

export class RoomSession {
  readonly code: string;
  readonly me: Member;
  readonly isHost: boolean;
  private identity: Identity | null = null;
  private transport: Transport;
  private listeners = new Set<(s: RoomSnapshot) => void>();
  private snapshot: RoomSnapshot;
  private hostPin?: string;
  private pinnedHostKey: PublicJwk | null = null;
  private queue: Promise<void> = Promise.resolve();
  private timers: ReturnType<typeof setInterval>[] = [];
  private lastStateAt = 0;
  private joinTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private rate = new Map<string, { n: number; at: number }>();

  // host-only bookkeeping
  private keys = new Map<string, PublicJwk>();
  private lastSeen = new Map<string, number>();
  private banned = new Set<string>();
  private customPool: { by: string; text: string }[] = [];
  private miniState: MiniState | null = null;
  private alertSeq = 0;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private deck = newDeck();
  private broadcastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: RoomOptions) {
    this.code = opts.code;
    this.me = opts.me;
    this.isHost = opts.role === 'host';
    this.hostPin = opts.hostPin;
    this.transport = opts.transport ?? createTransport();
    this.snapshot = { state: null, error: null, connecting: true, hostSlow: false, myId: opts.me.id, isHost: this.isHost };
    this.init(opts).catch(() => this.fail('connection'));
  }

  subscribe(cb: (s: RoomSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.snapshot);
    return () => this.listeners.delete(cb);
  }

  get current() {
    return this.snapshot;
  }

  private emit(patch: Partial<RoomSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const l of this.listeners) l(this.snapshot);
  }

  private fail(error: RoomError) {
    if (this.closed) return;
    this.emit({ error, connecting: false });
    this.shutdown();
  }

  private async init(opts: RoomOptions) {
    this.identity = await createIdentity();
    await this.transport.open(
      this.code,
      (env) => {
        this.queue = this.queue.then(() => this.receive(env)).catch(() => undefined);
      },
      (s) => {
        if (s === 'error') this.fail('connection');
      },
    );
    if (this.closed) return;
    if (this.isHost) {
      const s = opts.settings ?? { level: 2 as Level, drink: 'sips' as DrinkMode, lang: 'en' as Lang };
      this.keys.set(this.me.id, this.identity.publicJwk);
      const state: RoomState = {
        v: 1,
        seq: 1,
        code: this.code,
        hostId: this.me.id,
        hostKey: this.identity.publicJwk,
        phase: 'lobby',
        locked: false,
        mode: 'mix',
        level: s.level,
        drink: s.drink,
        lang: s.lang,
        players: [this.me],
        card: null,
        cardNo: 0,
        turnId: null,
        votes: {},
        revealed: false,
        scores: {},
        customCount: 0,
        rules: [],
        mini: null,
        alerts: [],
      };
      this.emit({ state, connecting: false });
      this.broadcastState();
      this.timers.push(setInterval(() => this.hostTick(), HEARTBEAT_MS));
    } else {
      await this.post({ t: 'hello', name: this.me.name, color: this.me.color, key: this.identity.publicJwk });
      this.joinTimer = setTimeout(() => {
        if (!this.snapshot.state) this.fail('notFound');
      }, JOIN_TIMEOUT_MS);
      this.timers.push(setInterval(() => this.guestTick(), HEARTBEAT_MS));
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onWake);
  }

  /** Phones suspend pages when locked: resync the moment we're visible again. */
  private onWake = () => {
    if (document.visibilityState !== 'visible' || this.closed || !this.identity) return;
    if (this.isHost) this.broadcastState();
    else void this.post({ t: 'hello', name: this.me.name, color: this.me.color, key: this.identity.publicJwk });
  };

  /** Public key fingerprint of the host, for invite links. */
  async hostFingerprint(): Promise<string | null> {
    const k = this.snapshot.state?.hostKey;
    return k ? fingerprint(k) : null;
  }

  /* ------------------------------ wire ------------------------------ */

  private outQ: Promise<void> = Promise.resolve();

  /** Sign and send. Messages leave in the order they were posted. */
  private post(msg: Outgoing): Promise<void> {
    this.outQ = this.outQ
      .then(async () => {
        if (!this.identity || this.closed) return;
        const body = JSON.stringify({ ...msg, room: this.code, ts: Date.now() });
        const s = await sign(this.identity, body);
        if (!this.closed) this.transport.send({ f: this.me.id, b: body, s });
      })
      .catch(() => undefined);
    return this.outQ;
  }

  private allow(from: string): boolean {
    const now = Date.now();
    const r = this.rate.get(from);
    if (!r || now - r.at > 5000) {
      this.rate.set(from, { n: 1, at: now });
      return true;
    }
    r.n += 1;
    return r.n <= 25;
  }

  private async receive(env: Envelope) {
    if (this.closed || !isObj(env)) return;
    const { f, b, s } = env as unknown as Record<string, unknown>;
    if (typeof f !== 'string' || typeof b !== 'string' || typeof s !== 'string') return;
    if (f.length > 64 || b.length > 48000 || s.length > 200 || f === this.me.id) return;
    if (!this.allow(f)) return;
    let body: Body;
    try {
      body = JSON.parse(b);
    } catch {
      return;
    }
    if (!isObj(body) || body.room !== this.code || typeof body.ts !== 'number') return;
    if (Math.abs(Date.now() - body.ts) > MAX_SKEW_MS) return;

    if (this.isHost) await this.hostReceive(f, b, s, body);
    else await this.guestReceive(f, b, s, body);
  }

  /* ------------------------------ guest ------------------------------ */

  private async guestReceive(from: string, raw: string, sig: string, body: Body) {
    if (body.t !== 'state' && body.t !== 'deny' && body.t !== 'closed') return;
    if (body.t === 'state') {
      const state = validState(body.state, this.code);
      if (!state || state.hostId !== from) return;
      if (!this.pinnedHostKey) {
        if (this.hostPin && (await fingerprint(state.hostKey)) !== this.hostPin) return;
        if (!(await verify(state.hostKey, raw, sig))) return;
        this.pinnedHostKey = state.hostKey;
      } else {
        if (!sameKey(this.pinnedHostKey, state.hostKey)) return;
        if (!(await verify(this.pinnedHostKey, raw, sig))) return;
      }
      const prev = this.snapshot.state;
      if (prev && state.seq < prev.seq) return; // stale / replayed
      this.lastStateAt = Date.now();
      if (this.joinTimer) {
        clearTimeout(this.joinTimer);
        this.joinTimer = null;
      }
      this.emit({ state, connecting: false, hostSlow: false });
      return;
    }
    // deny / closed must come from the pinned host
    // The host always sends a state before a deny, so the key is pinned by now.
    if (!this.pinnedHostKey || from !== this.snapshot.state?.hostId) return;
    if (!(await verify(this.pinnedHostKey, raw, sig))) return;
    if (body.t === 'closed') this.fail('hostLeft');
    else if (body.to === this.me.id) this.fail(body.reason);
  }

  private guestTick() {
    void this.post({ t: 'hello', name: this.me.name, color: this.me.color, key: this.identity!.publicJwk });
    if (!this.snapshot.state) return;
    const quiet = Date.now() - this.lastStateAt;
    if (quiet > HOST_GONE_MS) this.fail('hostLeft');
    else if (quiet > HOST_SLOW_MS !== this.snapshot.hostSlow) this.emit({ hostSlow: quiet > HOST_SLOW_MS });
  }

  vote(choice: string) {
    const st = this.snapshot.state;
    if (!st || st.revealed) return;
    if (this.isHost) this.hostApplyVote(this.me.id, st.cardNo, choice);
    else {
      // optimistic local echo so the button reacts instantly
      this.emit({ state: { ...st, votes: { ...st.votes, [this.me.id]: choice } } });
      void this.post({ t: 'vote', cardNo: st.cardNo, choice });
    }
  }

  chooseTruthOrDare(choice: 'truth' | 'dare') {
    const st = this.snapshot.state;
    if (!st) return;
    if (this.isHost) this.hostApplyTD(this.me.id, st.cardNo, choice);
    else void this.post({ t: 'td', cardNo: st.cardNo, choice });
  }

  addCard(text: string): boolean {
    const clean = cleanCard(text);
    if (!clean) return false;
    if (this.isHost) this.hostAddCard(this.me.id, clean);
    else void this.post({ t: 'card', text: clean });
    return true;
  }

  leave() {
    if (this.closed) return;
    void this.post(this.isHost ? { t: 'closed' } : { t: 'bye' }).then(() => this.shutdown());
  }

  private shutdown() {
    if (this.closed) return;
    this.closed = true;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onWake);
    for (const t of this.timers) clearInterval(t);
    if (this.joinTimer) clearTimeout(this.joinTimer);
    if (this.broadcastTimer) clearTimeout(this.broadcastTimer);
    this.stopTicker();
    // give the last message a moment to flush
    setTimeout(() => this.transport.close(), 300);
  }

  /* ------------------------------ host ------------------------------ */

  private get st(): RoomState {
    return this.snapshot.state!;
  }

  private update(patch: Partial<RoomState>) {
    if (!this.snapshot.state) return;
    this.emit({ state: { ...this.st, ...patch, seq: this.st.seq + 1 } });
    this.scheduleBroadcast();
  }

  private scheduleBroadcast() {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      this.broadcastState();
    }, 40);
  }

  private broadcastState() {
    if (this.snapshot.state) void this.post({ t: 'state', state: this.snapshot.state });
  }

  private hostTick() {
    const now = Date.now();
    const st = this.st;
    const alive = st.players.filter((p) => p.id === this.me.id || now - (this.lastSeen.get(p.id) ?? 0) < PLAYER_TIMEOUT_MS);
    if (alive.length !== st.players.length) this.update({ players: alive });
    else this.broadcastState(); // heartbeat
  }

  private async hostReceive(from: string, raw: string, sig: string, body: Body) {
    if (body.t === 'hello') {
      if (!isPublicJwk(body.key)) return;
      const known = this.keys.get(from);
      if (known && !sameKey(known, body.key)) return; // someone is trying to take over an id
      if (!(await verify(body.key, raw, sig))) return;
      if (this.banned.has(from)) return this.deny(from, 'kicked');
      const name = cleanName(body.name);
      if (!name) return;
      const exists = this.st.players.find((p) => p.id === from);
      if (!exists) {
        if (this.st.locked) return this.deny(from, 'locked');
        if (this.st.players.length >= MAX_ROOM_PLAYERS) return this.deny(from, 'full');
      }
      this.keys.set(from, body.key);
      this.lastSeen.set(from, Date.now());
      const color = typeof body.color === 'number' ? Math.abs(Math.floor(body.color)) % PLAYER_COLORS.length : 0;
      if (!exists) this.update({ players: [...this.st.players, { id: from, name: uniqueName(name, this.st.players), color }] });
      else this.broadcastState(); // let a reconnecting player catch up right away
      return;
    }
    const key = this.keys.get(from);
    if (!key || !this.st.players.some((p) => p.id === from)) return;
    if (!(await verify(key, raw, sig))) return;
    this.lastSeen.set(from, Date.now());
    switch (body.t) {
      case 'vote':
        if (typeof body.choice === 'string' && typeof body.cardNo === 'number') this.hostApplyVote(from, body.cardNo, body.choice);
        break;
      case 'td':
        if ((body.choice === 'truth' || body.choice === 'dare') && typeof body.cardNo === 'number') this.hostApplyTD(from, body.cardNo, body.choice);
        break;
      case 'card':
        this.hostAddCard(from, cleanCard(body.text));
        break;
      case 'act': {
        const action = validAction(body.action);
        if (action) this.hostApplyMini(action, from);
        break;
      }
      case 'bye':
        this.update({ players: this.st.players.filter((p) => p.id !== from) });
        break;
    }
  }

  private deny(to: string, reason: 'locked' | 'full' | 'kicked') {
    // State first, so a brand-new guest can pin the host key and trust the deny.
    this.broadcastState();
    void this.post({ t: 'deny', to, reason });
  }

  private ctx(): DrawCtx {
    const st = this.st;
    const t = STRINGS[st.lang];
    return {
      pack: PACKS[st.lang],
      level: st.level,
      players: st.players,
      custom: this.customPool.map((c) => c.text),
      penalty: (n) => t.penalty(st.drink, n),
      someone: t.common.someone,
    };
  }

  setOptions(patch: Partial<Pick<RoomState, 'mode' | 'level' | 'drink' | 'lang' | 'locked'>>) {
    if (!this.isHost) return;
    this.update(patch);
  }

  start(mode: ModeId) {
    if (!this.isHost) return;
    this.deck = newDeck();
    // a random player starts
    this.deck.turn = this.st.players.length ? randInt(cryptoRng, this.st.players.length) : 0;
    this.stopTicker();
    const kind = MINI_OF[mode];
    this.miniState = kind ? initMini(kind, this.st.players) : null;
    this.update({ mode, phase: 'playing', card: null, cardNo: 0, votes: {}, revealed: false, rules: [], turnId: null, mini: this.miniState?.pub ?? null, alerts: [] });
    if (!kind) this.next();
  }

  /** Table-game action: guests send it to the host, the host applies it. */
  /**
   * Everyone — the host included — can only act on their own turn.
   * `override` lets the host act for a player who left their phone.
   */
  act(action: MiniAction, override = false) {
    if (this.isHost) this.hostApplyMini(action, override ? HOST : this.me.id);
    else void this.post({ t: 'act', action });
  }

  private hostApplyMini(action: MiniAction, by: string) {
    if (!this.miniState || this.st.phase !== 'playing') return;
    const res = applyMini(this.miniState, action, by, this.st.players, { host: by === HOST || by === this.me.id });
    if (!res) return; // not your turn / not allowed
    this.miniState = res.st;
    const patch = this.withDrinks(res.drinks);
    this.update({ ...patch, mini: res.st.pub });
    if (res.st.pub.kind === 'horse') {
      if (res.st.pub.phase === 'race') this.startTicker();
      else this.stopTicker();
    }
  }

  /** Add drinks to the scoreboard and to the alert list every phone watches. */
  private withDrinks(drinks: Drink[]): Partial<RoomState> {
    if (!drinks.length) return {};
    const merged = new Map<string, { n: number; chug: boolean }>();
    for (const d of drinks) {
      const cur = merged.get(d.id) ?? { n: 0, chug: false };
      cur.n += d.n;
      cur.chug ||= !!d.chug;
      merged.set(d.id, cur);
    }
    const scores = { ...this.st.scores };
    const alerts = this.st.alerts.slice();
    for (const [id, { n, chug }] of merged) {
      scores[id] = (scores[id] ?? 0) + (chug ? 5 : n);
      alerts.push({ seq: ++this.alertSeq, id, n, chug });
    }
    return { scores, alerts: alerts.slice(-12) };
  }

  private startTicker() {
    if (this.ticker) return;
    this.ticker = setInterval(() => this.hostApplyMini({ a: 'tick' }, HOST), 600);
  }

  private stopTicker() {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
  }

  next() {
    if (!this.isHost || this.st.phase !== 'playing' || this.miniState) return;
    const last = this.st.card?.kind;
    const card = drawCard(this.st.mode, this.deck, this.ctx(), last);
    const turnId = card.kind === 'td-turn' ? (this.st.players.find((p) => p.name === card.player)?.id ?? null) : null;
    const rules = card.kind === 'rule' ? [...this.st.rules, card.text].slice(-3) : this.st.rules;
    this.update({ card, cardNo: this.st.cardNo + 1, votes: {}, revealed: false, turnId, rules });
  }

  reveal() {
    if (!this.isHost) return;
    const st = this.st;
    const drinks: Drink[] = [];
    const bump = (id: string, n: number) => drinks.push({ id, n, why: 'vote' });
    const counts = new Map<string, number>();
    for (const c of Object.values(st.votes)) counts.set(c, (counts.get(c) ?? 0) + 1);
    if (st.card?.kind === 'most-likely') {
      for (const [id, n] of counts) if (st.players.some((p) => p.id === id)) bump(id, n);
    } else if (st.card?.kind === 'wyr') {
      const a = counts.get('a') ?? 0;
      const b = counts.get('b') ?? 0;
      const losers = a === b ? ['a', 'b'] : a < b ? ['a'] : ['b'];
      for (const [voter, c] of Object.entries(st.votes)) if (losers.includes(c)) bump(voter, 1);
    }
    this.update({ revealed: true, ...this.withDrinks(drinks) });
  }

  backToLobby() {
    if (!this.isHost) return;
    this.stopTicker();
    this.miniState = null;
    this.update({ phase: 'lobby', card: null, votes: {}, revealed: false, turnId: null, mini: null });
  }

  kick(id: string) {
    if (!this.isHost || id === this.me.id) return;
    this.banned.add(id);
    this.update({ players: this.st.players.filter((p) => p.id !== id) });
    void this.post({ t: 'deny', to: id, reason: 'kicked' });
  }

  addScore(id: string, delta: number) {
    if (!this.isHost) return;
    const cur = this.st.scores[id] ?? 0;
    this.update({ scores: { ...this.st.scores, [id]: Math.max(0, cur + delta) } });
  }

  private hostApplyVote(voter: string, cardNo: number, choice: string) {
    const st = this.st;
    if (cardNo !== st.cardNo || st.revealed || !st.card) return;
    if (st.card.kind === 'wyr' && choice !== 'a' && choice !== 'b') return;
    if (st.card.kind === 'most-likely' && !st.players.some((p) => p.id === choice)) return;
    if (st.card.kind !== 'wyr' && st.card.kind !== 'most-likely') return;
    const votes = { ...st.votes, [voter]: choice };
    this.update({ votes });
    // auto-reveal once everybody voted
    if (st.players.every((p) => votes[p.id])) this.reveal();
  }

  private hostApplyTD(from: string, cardNo: number, choice: 'truth' | 'dare') {
    const st = this.st;
    if (cardNo !== st.cardNo || st.card?.kind !== 'td-turn') return;
    if (from !== st.turnId && from !== this.me.id) return;
    const card = resolveTruthOrDare(choice, st.card.player, this.deck, this.ctx());
    this.update({ card, turnId: null });
  }

  private hostAddCard(from: string, text: string) {
    if (!text || this.customPool.length >= MAX_CUSTOM) return;
    if (this.customPool.filter((c) => c.by === from).length >= 30) return;
    this.customPool.push({ by: from, text });
    this.update({ customCount: this.customPool.length });
  }
}

function uniqueName(name: string, players: Member[]): string {
  if (!players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return name;
  for (let i = 2; i < 50; i++) {
    const candidate = `${name.slice(0, 17)} ${i}`;
    if (!players.some((p) => p.name.toLowerCase() === candidate.toLowerCase())) return candidate;
  }
  return name;
}
