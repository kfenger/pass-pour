/**
 * Børsen — a stock-market bluffing game. Pure logic; the room host runs it.
 * Companies are fictional. `pub` is shown on the big market screen and on
 * every phone; `priv` (true market moves, tips, portfolios) stays on the
 * host and each player only receives their own part, encrypted.
 */
import type { Player } from './types';
import { cryptoRng, randInt, shuffle, type Rng } from './random';
import type { Drink } from './minigames';

export const STOCKS = [
  { id: 'FJORD', emoji: '🐟', start: 100, color: '#3498DB' },
  { id: 'NORD', emoji: '⚡', start: 80, color: '#F1C40F' },
  { id: 'TROLL', emoji: '🍺', start: 60, color: '#E67E22' },
  { id: 'VIKN', emoji: '💻', start: 140, color: '#9B59B6' },
  { id: 'POLAR', emoji: '🏦', start: 120, color: '#1ABC9C' },
] as const;
export type StockId = (typeof STOCKS)[number]['id'];
export const STOCK_IDS = STOCKS.map((s) => s.id) as StockId[];
export const START_CASH = 1000;

export interface BorsenConfig {
  rounds: number;
  tradeSec: number;
  /** sips when your portfolio falls (a big fall adds one) */
  crash: number;
  /** sips you may give out when your portfolio rises */
  profit: number;
  /** sips for being fooled */
  fooled: number;
  /** sips for a caught insider */
  insider: number;
  /** extra sips for going (almost) bankrupt */
  bankrupt: number;
  /** sips the winner hands out at the end */
  winner: number;
}

export const DEFAULT_BORSEN: BorsenConfig = { rounds: 5, tradeSec: 120, crash: 1, profit: 1, fooled: 1, insider: 3, bankrupt: 3, winner: 5 };

/** Reasonable limits for every setting. */
export const BORSEN_LIMITS: Record<keyof BorsenConfig, [number, number]> = {
  rounds: [3, 8], tradeSec: [45, 300], crash: [1, 3], profit: [1, 3], fooled: [1, 3], insider: [1, 5], bankrupt: [1, 5], winner: [1, 10],
};

export function clampConfig(c: Partial<BorsenConfig>): BorsenConfig {
  const out = { ...DEFAULT_BORSEN };
  for (const k of Object.keys(BORSEN_LIMITS) as (keyof BorsenConfig)[]) {
    const v = c[k];
    const [lo, hi] = BORSEN_LIMITS[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, Math.round(v)));
  }
  return out;
}

export interface Tip {
  stock: StockId;
  dir: 'up' | 'down';
}

export interface Portfolio {
  cash: number;
  shares: Record<StockId, number>;
}

/** What one player is allowed to see (sent to them privately). */
export interface PrivateView {
  round: number;
  insider: boolean;
  tips: Tip[];
  portfolio: Portfolio;
}

export interface BorsenPub {
  kind: 'borsen';
  phase: 'trade' | 'reveal' | 'vote' | 'final';
  round: number;
  /** players taking part (the market screen does not play) */
  ids: string[];
  prices: Record<StockId, number>;
  history: Record<StockId, number[]>;
  /** % change per stock, shown after the reveal */
  changes: Record<StockId, number> | null;
  /** host clock when trading ends */
  endsAt: number | null;
  /** portfolio value per player, published at each reveal */
  totals: Record<string, number>;
  deltas: Record<string, number>;
  ready: string[];
  votes: Record<string, string>;
  /** revealed after the vote */
  insider: string | null;
  caught: boolean | null;
  /** players who reported being fooled this round */
  fooled: string[];
  config: BorsenConfig;
  seq: number;
}

export interface BorsenPriv {
  moves: Record<StockId, number>;
  insider: string;
  tips: Record<string, Tip[]>;
  portfolios: Record<string, Portfolio>;
}

export interface BorsenState {
  pub: BorsenPub;
  priv: BorsenPriv;
}

export type BorsenAction =
  | { a: 'trade'; stock: StockId; qty: number }
  | { a: 'ready' }
  | { a: 'vote'; target: string }
  | { a: 'fooled' }
  | { a: 'reveal' }
  | { a: 'closeVote' }
  | { a: 'next' };

const MOVES = [-45, -30, -20, -12, -6, 6, 12, 20, 32, 50];
const emptyShares = (): Record<StockId, number> => Object.fromEntries(STOCK_IDS.map((s) => [s, 0])) as Record<StockId, number>;

export function portfolioValue(p: Portfolio, prices: Record<StockId, number>): number {
  return Math.round(p.cash + STOCK_IDS.reduce((sum, s) => sum + (p.shares[s] ?? 0) * prices[s], 0));
}

/** Decide the secret moves for a round and hand out tips. */
function newRound(players: string[], rng: Rng): Pick<BorsenPriv, 'moves' | 'insider' | 'tips'> {
  const moves = Object.fromEntries(STOCK_IDS.map((s) => [s, MOVES[randInt(rng, MOVES.length)]])) as Record<StockId, number>;
  const insider = players[randInt(rng, players.length)];
  const tips: Record<string, Tip[]> = {};
  for (const id of players) {
    if (id === insider) {
      // the Insider knows the truth about every stock
      tips[id] = STOCK_IDS.map((s) => ({ stock: s, dir: moves[s] >= 0 ? 'up' : 'down' }));
    } else {
      // everyone else hears two rumours — each one true about 60% of the time
      tips[id] = shuffle(rng, STOCK_IDS)
        .slice(0, 2)
        .map((s) => {
          const truth: Tip['dir'] = moves[s] >= 0 ? 'up' : 'down';
          return { stock: s, dir: rng() < 0.6 ? truth : truth === 'up' ? 'down' : 'up' };
        });
    }
  }
  return { moves, insider, tips };
}

export function initBorsen(players: Player[], config: Partial<BorsenConfig>, now: number, rng: Rng = cryptoRng): BorsenState {
  const cfg = clampConfig(config);
  const ids = players.map((p) => p.id);
  const prices = Object.fromEntries(STOCKS.map((s) => [s.id, s.start])) as Record<StockId, number>;
  const portfolios = Object.fromEntries(ids.map((id) => [id, { cash: START_CASH, shares: emptyShares() }]));
  return {
    pub: {
      kind: 'borsen', phase: 'trade', round: 1, ids, prices, history: Object.fromEntries(STOCK_IDS.map((s) => [s, [prices[s]]])) as Record<StockId, number[]>,
      changes: null, endsAt: now + cfg.tradeSec * 1000, totals: Object.fromEntries(ids.map((id) => [id, START_CASH])), deltas: {},
      ready: [], votes: {}, insider: null, caught: null, fooled: [], config: cfg, seq: 1,
    },
    priv: { ...newRound(ids, rng), portfolios },
  };
}

export function privateView(st: BorsenState, id: string): PrivateView | null {
  const portfolio = st.priv.portfolios[id];
  if (!portfolio) return null;
  return { round: st.pub.round, insider: st.priv.insider === id, tips: st.priv.tips[id] ?? [], portfolio };
}

/**
 * Apply an action. `by` is the player id, or 'host' for the market screen.
 * Returns null when not allowed. `drinks` are penalties to hand out.
 */
export function borsenAct(st: BorsenState, act: BorsenAction, by: string, now: number, rng: Rng = cryptoRng): { st: BorsenState; drinks: Drink[]; notes: string[] } | null {
  const host = by === 'host';
  const pub = st.pub;
  const playing = pub.ids.includes(by);
  const drinks: Drink[] = [];
  const notes: string[] = [];
  const next = (p: Partial<BorsenPub>, priv: Partial<BorsenPriv> = {}): BorsenState => ({ pub: { ...pub, ...p, seq: pub.seq + 1 }, priv: { ...st.priv, ...priv } });

  switch (act.a) {
    case 'trade': {
      if (pub.phase !== 'trade' || !playing || !STOCK_IDS.includes(act.stock) || !Number.isInteger(act.qty) || act.qty === 0 || Math.abs(act.qty) > 1000) return null;
      if (pub.endsAt !== null && now > pub.endsAt + 1500) return null; // trading closed
      const p = st.priv.portfolios[by];
      const price = pub.prices[act.stock];
      const shares = { ...p.shares };
      let cash = p.cash;
      if (act.qty > 0) {
        const qty = Math.min(act.qty, Math.floor(cash / price));
        if (qty <= 0) return null;
        cash -= qty * price;
        shares[act.stock] += qty;
      } else {
        const qty = Math.min(-act.qty, shares[act.stock]);
        if (qty <= 0) return null;
        cash += qty * price;
        shares[act.stock] -= qty;
      }
      return { st: next({}, { portfolios: { ...st.priv.portfolios, [by]: { cash, shares } } }), drinks, notes };
    }
    case 'ready': {
      if (pub.phase !== 'trade' || !playing || pub.ready.includes(by)) return null;
      return { st: next({ ready: [...pub.ready, by] }), drinks, notes };
    }
    case 'reveal': {
      if (!host || pub.phase !== 'trade') return null;
      // the market moves: apply the secret changes
      const prices = { ...pub.prices };
      const history = { ...pub.history };
      for (const s of STOCK_IDS) {
        prices[s] = Math.max(5, Math.round(pub.prices[s] * (1 + st.priv.moves[s] / 100)));
        history[s] = [...history[s], prices[s]].slice(-12);
      }
      const totals: Record<string, number> = {};
      const deltas: Record<string, number> = {};
      const c = pub.config;
      for (const id of pub.ids) {
        const before = portfolioValue(st.priv.portfolios[id], pub.prices);
        const after = portfolioValue(st.priv.portfolios[id], prices);
        totals[id] = after;
        deltas[id] = after - before;
        if (after < before) {
          // market crash for you: a big fall (over 20%) costs one more
          drinks.push({ id, n: c.crash + (after < before * 0.8 ? 1 : 0), why: 'vote' });
        }
        if (after < START_CASH * 0.1) drinks.push({ id, n: c.bankrupt, why: 'vote' });
      }
      return { st: next({ phase: 'reveal', prices, history, changes: { ...st.priv.moves }, totals, deltas, endsAt: null }), drinks, notes };
    }
    case 'fooled': {
      // self-report: "I bought what someone talked up and it crashed"
      if (pub.phase !== 'reveal' && pub.phase !== 'vote') return null;
      if (!playing || pub.fooled.includes(by)) return null;
      drinks.push({ id: by, n: pub.config.fooled, why: 'vote' });
      return { st: next({ fooled: [...pub.fooled, by] }), drinks, notes };
    }
    case 'vote': {
      if (pub.phase !== 'vote' && pub.phase !== 'reveal') return null;
      if (!playing || !pub.ids.includes(act.target) || act.target === by) return null;
      return { st: next({ votes: { ...pub.votes, [by]: act.target } }), drinks, notes };
    }
    case 'closeVote': {
      if (!host || (pub.phase !== 'reveal' && pub.phase !== 'vote')) return null;
      const counts = new Map<string, number>();
      for (const v of Object.values(pub.votes)) counts.set(v, (counts.get(v) ?? 0) + 1);
      const insider = st.priv.insider;
      const top = Math.max(0, ...counts.values());
      const caught = top > 0 && counts.get(insider) === top && [...counts.values()].filter((n) => n === top).length === 1;
      const portfolios = { ...st.priv.portfolios };
      if (caught) drinks.push({ id: insider, n: pub.config.insider, why: 'vote' });
      else portfolios[insider] = { ...portfolios[insider], cash: portfolios[insider].cash + 150 }; // got away with it
      const totals = { ...pub.totals, [insider]: portfolioValue(portfolios[insider], pub.prices) };
      return { st: next({ phase: 'vote', insider, caught, totals }, { portfolios }), drinks, notes };
    }
    case 'next': {
      if (!host || pub.phase !== 'vote' || pub.insider === null) return null;
      if (pub.round >= pub.config.rounds) {
        return { st: next({ phase: 'final' }), drinks, notes };
      }
      return {
        st: next(
          { phase: 'trade', round: pub.round + 1, changes: null, endsAt: now + pub.config.tradeSec * 1000, ready: [], votes: {}, insider: null, caught: null, fooled: [], deltas: {} },
          newRound(pub.ids, rng),
        ),
        drinks,
        notes,
      };
    }
  }
}

/* ------------------------- network validation ------------------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const idList = (v: unknown, max = 16) => Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string' && x.length <= 64);
const stockMap = (v: unknown, lo: number, hi: number) => isObj(v) && STOCK_IDS.every((s) => num(v[s], lo, hi));
const idMap = (v: unknown, check: (x: unknown) => boolean) => isObj(v) && Object.keys(v).length <= 16 && Object.entries(v).every(([k, x]) => k.length <= 64 && check(x));

export function validBorsenPub(v: unknown): BorsenPub | null {
  if (!isObj(v) || v.kind !== 'borsen') return null;
  if (!['trade', 'reveal', 'vote', 'final'].includes(v.phase as string) || !num(v.round, 1, 20) || !idList(v.ids)) return null;
  if (!stockMap(v.prices, 0, 1e7) || !isObj(v.history) || !STOCK_IDS.every((s) => Array.isArray((v.history as Record<string, unknown>)[s]) && ((v.history as Record<string, unknown[]>)[s]).length <= 12 && ((v.history as Record<string, unknown[]>)[s]).every((x) => num(x, 0, 1e7)))) return null;
  if (!(v.changes === null || stockMap(v.changes, -100, 1000)) || !(v.endsAt === null || num(v.endsAt, 0, 1e15))) return null;
  if (!idMap(v.totals, (x) => num(x, -1e9, 1e9)) || !idMap(v.deltas, (x) => num(x, -1e9, 1e9))) return null;
  if (!idList(v.ready) || !idMap(v.votes, (x) => typeof x === 'string' && x.length <= 64) || !idList(v.fooled)) return null;
  if (!(v.insider === null || (typeof v.insider === 'string' && v.insider.length <= 64)) || !(v.caught === null || typeof v.caught === 'boolean')) return null;
  if (!isObj(v.config) || !num(v.seq, 0, 1e9)) return null;
  return { ...(v as unknown as BorsenPub), config: clampConfig(v.config as Partial<BorsenConfig>) };
}

export function validBorsenAction(v: unknown): BorsenAction | null {
  if (!isObj(v)) return null;
  switch (v.a) {
    case 'trade':
      return STOCK_IDS.includes(v.stock as StockId) && Number.isInteger(v.qty) && (v.qty as number) !== 0 && Math.abs(v.qty as number) <= 1000 ? { a: 'trade', stock: v.stock as StockId, qty: v.qty as number } : null;
    case 'ready':
    case 'fooled':
      return { a: v.a };
    case 'vote':
      return typeof v.target === 'string' && v.target.length <= 64 ? { a: 'vote', target: v.target } : null;
    default:
      return null; // reveal / closeVote / next are host-only
  }
}

export function validPrivateView(v: unknown): PrivateView | null {
  if (!isObj(v) || !num(v.round, 1, 20) || typeof v.insider !== 'boolean' || !Array.isArray(v.tips) || v.tips.length > 5) return null;
  const tips: Tip[] = [];
  for (const t of v.tips) {
    if (!isObj(t) || !STOCK_IDS.includes(t.stock as StockId) || (t.dir !== 'up' && t.dir !== 'down')) return null;
    tips.push({ stock: t.stock as StockId, dir: t.dir });
  }
  const p = v.portfolio;
  if (!isObj(p) || !num(p.cash, 0, 1e9) || !stockMap(p.shares, 0, 1e7)) return null;
  return { round: v.round as number, insider: v.insider, tips, portfolio: { cash: p.cash as number, shares: p.shares as Record<StockId, number> } };
}
