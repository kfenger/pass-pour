/**
 * Multiplayer casino tables: Roulette, Blackjack, Texas Hold'em poker and the
 * turn-based chip games (Higher or Lower, Red or Black, Odd or Even, High
 * Card). Chips are virtual only. Pure logic: the same code runs on one phone
 * and on the room host's phone; hidden cards stay in `priv`.
 */
import type { Player } from './types';
import { fullDeck, isRed, udValue, type PlayingCard } from './engine';
import { randInt, type Rng } from './random';
import { casinoAct, initCasino, type CasinoAction, type CasinoGame, type CasinoState } from './casino';

export const CHIP_START = 1000;
export const REBUY = 500;

export function bankFor(players: Player[], chips?: Record<string, number>): Record<string, number> {
  return Object.fromEntries(players.map((p) => [p.id, chips && typeof chips[p.id] === 'number' ? chips[p.id] : CHIP_START]));
}

/* =============================== Roulette =============================== */

export const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
/** European wheel order (single zero). */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];

export type RBetType = 'red' | 'black' | 'odd' | 'even' | 'low' | 'high' | 'd1' | 'd2' | 'd3' | 'num';
export interface RBet {
  t: RBetType;
  n?: number;
  amt: number;
}
export interface RoulettePub {
  kind: 'roulette';
  phase: 'bet' | 'result';
  chips: Record<string, number>;
  bets: Record<string, RBet[]>;
  result: number | null;
  /** chips paid back per player after the spin (0 = lost) */
  wins: Record<string, number>;
  spins: number;
  history: number[];
  /** players who pressed "Ready" — the wheel spins when everyone is ready */
  ready: string[];
}

/** Total paid back (stake included) if `n` comes up. */
export function rouletteReturn(b: RBet, n: number): number {
  const hit = (() => {
    if (b.t === 'num') return b.n === n;
    if (n === 0) return false; // zero loses every outside bet
    switch (b.t) {
      case 'red':
        return RED_NUMBERS.has(n);
      case 'black':
        return !RED_NUMBERS.has(n);
      case 'odd':
        return n % 2 === 1;
      case 'even':
        return n % 2 === 0;
      case 'low':
        return n <= 18;
      case 'high':
        return n >= 19;
      case 'd1':
        return n <= 12;
      case 'd2':
        return n >= 13 && n <= 24;
      case 'd3':
        return n >= 25;
    }
  })();
  if (!hit) return 0;
  const mult = b.t === 'num' ? 36 : b.t === 'd1' || b.t === 'd2' || b.t === 'd3' ? 3 : 2;
  return b.amt * mult;
}

/* =============================== Blackjack =============================== */

export interface BJHand {
  cards: PlayingCard[];
  bet: number;
  status: 'playing' | 'stand' | 'bust' | 'blackjack';
  doubled: boolean;
  /** made by splitting (21 is then not a blackjack) */
  split?: boolean;
  result: 'win' | 'lose' | 'push' | 'bj' | null;
  payout: number;
}
export type BJLast = 'hit' | 'stand' | 'double' | 'split' | 'bust' | 'bj' | 'ins';
/**
 * Blackjack, played like at a real table: everyone bets and taps Ready, the
 * cards are dealt, all players play their own hands at the same time, then
 * the dealer (run automatically by the host's phone) reveals the hole card
 * and draws to 17.
 */
export interface BlackjackPub {
  kind: 'blackjack';
  /** insurance = the dealer shows an Ace and asks for insurance first */
  phase: 'bet' | 'insurance' | 'play' | 'dealer' | 'done';
  chips: Record<string, number>;
  /** bets placed before the deal */
  bets: Record<string, number>;
  /** each player's hands (more than one after a split) */
  hands: Record<string, BJHand[]>;
  /** which of a player's hands is being played */
  active: Record<string, number>;
  /** insurance placed (0 = declined); a key is set once the player decided */
  insurance: Record<string, number>;
  /** players who tapped Ready (bet phase) */
  ready: string[];
  /** last thing each player did, shown at their seat */
  last: Record<string, BJLast>;
  order: string[];
  /** dealer cards; during play only the up card is shown */
  dealer: PlayingCard[];
  /** the dealer's hole card is still face down */
  holeDown: boolean;
  rounds: number;
}

export const BJ_MAX_HANDS = 4;
export const bjCardValue = (c: PlayingCard) => (c.rank === 'A' ? 11 : ['K', 'Q', 'J', '10'].includes(c.rank) ? 10 : Number(c.rank));
/** Two cards of the same value can be split (also e.g. K + 10). */
export const bjCanSplit = (h: BJHand, handsCount: number) =>
  h.status === 'playing' && h.cards.length === 2 && bjCardValue(h.cards[0]) === bjCardValue(h.cards[1]) && handsCount < BJ_MAX_HANDS;

export function bjValue(cards: PlayingCard[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      total += 11;
    } else total += c.rank === 'K' || c.rank === 'Q' || c.rank === 'J' ? 10 : Number(c.rank);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
}

/* ============================ Texas Hold'em ============================= */

export const SMALL_BLIND = 10;
export const BIG_BLIND = 20;

export interface PokerSeat {
  /** chips put in on this street */
  bet: number;
  /** chips put in this hand */
  total: number;
  folded: boolean;
  allIn: boolean;
  acted: boolean;
}
export interface PokerWin {
  id: string;
  amount: number;
  /** hand category 0–8 (−1 = everyone else folded) */
  cat: number;
}
export interface PokerPub {
  kind: 'poker';
  phase: 'wait' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
  chips: Record<string, number>;
  /** players in this hand, in seat order */
  order: string[];
  seats: Record<string, PokerSeat>;
  button: number;
  toAct: number;
  board: PlayingCard[];
  currentBet: number;
  minRaise: number;
  pot: number;
  winners: PokerWin[];
  /** hole cards revealed at showdown */
  shown: Record<string, PlayingCard[]>;
  hands: number;
  last: { id: string; a: 'fold' | 'check' | 'call' | 'raise' | 'allin' | 'sb' | 'bb'; amt: number } | null;
}

/** Hand strength as a comparable array: [category, tiebreakers…]. */
export function rank5(cards: PlayingCard[]): number[] {
  const vals = cards.map((c) => udValue(c) + 2).sort((a, b) => b - a); // 2..14
  const flush = cards.every((c) => c.suit === cards[0].suit);
  const uniq = [...new Set(vals)];
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (vals[0] - vals[4] === 4) straightHigh = vals[0];
    else if (vals[0] === 14 && vals[1] === 5) straightHigh = 5; // A-2-3-4-5
  }
  const counts = new Map<number, number>();
  for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const byGroup = groups.map(([v]) => v);
  if (straightHigh && flush) return [8, straightHigh];
  if (groups[0][1] === 4) return [7, ...byGroup];
  if (groups[0][1] === 3 && groups[1][1] === 2) return [6, ...byGroup];
  if (flush) return [5, ...vals];
  if (straightHigh) return [4, straightHigh];
  if (groups[0][1] === 3) return [3, ...byGroup];
  if (groups[0][1] === 2 && groups[1][1] === 2) return [2, ...byGroup];
  if (groups[0][1] === 2) return [1, ...byGroup];
  return [0, ...vals];
}

export function compareRank(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Best 5-card hand out of 5–7 cards. */
export function bestHand(cards: PlayingCard[]): number[] {
  let best: number[] = [-1];
  const n = cards.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++)
          for (let e = d + 1; e < n; e++) {
            const r = rank5([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (compareRank(r, best) > 0) best = r;
          }
  return best;
}

/**
 * Split the pot, including side pots when someone is all-in.
 * `strength` returns a comparable rank for players still in the hand.
 */
export function settlePots(
  order: string[],
  totals: Record<string, number>,
  folded: Set<string>,
  strength: (id: string) => number[],
): Record<string, number> {
  const remaining = { ...totals };
  const won: Record<string, number> = {};
  for (let guard = 0; guard < 20; guard++) {
    const live = order.filter((id) => remaining[id] > 0);
    if (!live.length) break;
    const level = Math.min(...live.map((id) => remaining[id]));
    let part = 0;
    for (const id of live) {
      part += level;
      remaining[id] -= level;
    }
    const eligible = live.filter((id) => !folded.has(id));
    if (!eligible.length) {
      // only folded players reached this level: give their chips back
      for (const id of live) won[id] = (won[id] ?? 0) + level;
      continue;
    }
    let best: number[] = [-2];
    let winners: string[] = [];
    for (const id of eligible) {
      const r = strength(id);
      const c = compareRank(r, best);
      if (c > 0) {
        best = r;
        winners = [id];
      } else if (c === 0) winners.push(id);
    }
    const share = Math.floor(part / winners.length);
    let odd = part - share * winners.length;
    for (const id of order) {
      if (!winners.includes(id)) continue;
      won[id] = (won[id] ?? 0) + share + (odd > 0 ? 1 : 0);
      if (odd > 0) odd--;
    }
  }
  return won;
}

/* ===================== Turn games (existing casino) ===================== */

export interface CTurnPub extends Omit<CasinoState, 'deck'> {
  kind: 'ccard';
}

function rouletteSpin(pub: RoulettePub, rng: Rng) {
  const n = randInt(rng, 37);
  pub.result = n;
  pub.wins = {};
  for (const [id, bets] of Object.entries(pub.bets)) {
    const back = bets.reduce((s, b) => s + rouletteReturn(b, n), 0);
    pub.wins[id] = back;
    pub.chips[id] = (pub.chips[id] ?? 0) + back;
  }
  pub.phase = 'result';
  pub.spins += 1;
  pub.history = [n, ...pub.history].slice(0, 10);
  pub.ready = [];
}

/* =============================== Shared =============================== */

export type CasinoKind = 'roulette' | 'blackjack' | 'poker' | 'ccard';
export type CasinoPub = RoulettePub | BlackjackPub | PokerPub | CTurnPub;

export interface CasinoPriv {
  deck: PlayingCard[];
  /** blackjack: dealer's hidden second card */
  hole?: PlayingCard | null;
  /** poker: everyone's hole cards */
  holes?: Record<string, PlayingCard[]>;
}

export type CasinoMove =
  | { a: 'rbet'; t: RBetType; n?: number; amt: number; id?: string }
  | { a: 'rclear'; id?: string }
  | { a: 'rspin' }
  | { a: 'rready'; id?: string }
  | { a: 'rnext' }
  | { a: 'bjbet'; amt: number; id?: string }
  | { a: 'bjready'; id?: string }
  | { a: 'bjins'; take: boolean; id?: string }
  | { a: 'bjdealer' }
  | { a: 'hit'; id?: string }
  | { a: 'stand'; id?: string }
  | { a: 'double'; id?: string }
  | { a: 'split'; id?: string }
  | { a: 'bjnext' }
  | { a: 'pdeal' }
  | { a: 'fold' }
  | { a: 'check' }
  | { a: 'call' }
  | { a: 'raise'; to: number }
  | { a: 'allin' }
  | { a: 'cc'; move: CasinoAction }
  | { a: 'rebuy'; id?: string };

const draw = (priv: CasinoPriv, rng: Rng) => {
  if (!priv.deck.length) priv.deck = fullDeck(rng);
  return priv.deck.pop()!;
};

export function initCasinoMini(kind: CasinoKind, players: Player[], rng: Rng, opts: { chips?: Record<string, number>; game?: CasinoGame }): { pub: CasinoPub; priv: CasinoPriv } {
  const chips = bankFor(players, opts.chips);
  const priv: CasinoPriv = { deck: fullDeck(rng) };
  switch (kind) {
    case 'roulette':
      return { priv, pub: { kind, phase: 'bet', chips, bets: {}, result: null, wins: {}, spins: 0, history: [], ready: [] } };
    case 'blackjack':
      return { priv, pub: { kind, phase: 'bet', chips, bets: {}, hands: {}, active: {}, insurance: {}, ready: [], last: {}, order: [], dealer: [], holeDown: false, rounds: 0 } };
    case 'poker':
      return {
        priv,
        pub: {
          kind, phase: 'wait', chips, order: [], seats: {}, button: players.length ? randInt(rng, players.length) : 0, toAct: 0, board: [],
          currentBet: 0, minRaise: BIG_BLIND, pot: 0, winners: [], shown: {}, hands: 0, last: null,
        },
      };
    case 'ccard': {
      const { deck, ...rest } = initCasino(opts.game ?? 'updown', players, rng);
      // keep the shared chip bank
      return { priv: { deck }, pub: { kind, ...rest, chips } };
    }
  }
}

/** The player who must act now in a casino game. */
export function casinoTurn(pub: CasinoPub, players: Player[]): Player | null {
  const find = (id?: string) => players.find((p) => p.id === id) ?? null;
  switch (pub.kind) {
    case 'blackjack':
      return null; // everyone plays at the same time
    case 'poker':
      return ['preflop', 'flop', 'turn', 'river'].includes(pub.phase) ? find(pub.order[pub.toAct]) : null;
    case 'ccard':
      return pub.game === 'highcard' ? null : (players[pub.turn % Math.max(1, players.length)] ?? null);
    default:
      return null;
  }
}

/* ------------------------------ poker flow ------------------------------ */

function pokerNextActor(pub: PokerPub, from: number): number {
  const n = pub.order.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    const s = pub.seats[pub.order[i]];
    if (!s.folded && !s.allIn) return i;
  }
  return from;
}

function pokerFinish(pub: PokerPub, priv: CasinoPriv): void {
  const folded = new Set(pub.order.filter((id) => pub.seats[id].folded));
  const alive = pub.order.filter((id) => !folded.has(id));
  const totals = Object.fromEntries(pub.order.map((id) => [id, pub.seats[id].total]));
  if (alive.length === 1) {
    const amount = Object.values(totals).reduce((a, b) => a + b, 0);
    pub.chips[alive[0]] += amount;
    pub.winners = [{ id: alive[0], amount, cat: -1 }];
  } else {
    const ranks = Object.fromEntries(alive.map((id) => [id, bestHand([...(priv.holes?.[id] ?? []), ...pub.board])]));
    const won = settlePots(pub.order, totals, folded, (id) => ranks[id]);
    pub.winners = Object.entries(won)
      .filter(([id, amt]) => amt > 0 && !folded.has(id))
      .map(([id, amount]) => ({ id, amount, cat: ranks[id][0] }));
    for (const [id, amt] of Object.entries(won)) pub.chips[id] += amt;
    pub.shown = Object.fromEntries(alive.map((id) => [id, priv.holes?.[id] ?? []]));
  }
  pub.phase = 'showdown';
  pub.pot = 0;
}

/** Called after every action: end the street / hand when betting is done. */
function pokerAdvance(pub: PokerPub, priv: CasinoPriv, rng: Rng): void {
  const alive = pub.order.filter((id) => !pub.seats[id].folded);
  if (alive.length === 1) return pokerFinish(pub, priv);
  const canAct = alive.filter((id) => !pub.seats[id].allIn);
  const streetDone = canAct.every((id) => pub.seats[id].acted && pub.seats[id].bet === pub.currentBet) || (canAct.length <= 1 && canAct.every((id) => pub.seats[id].bet >= pub.currentBet));
  if (!streetDone) {
    pub.toAct = pokerNextActor(pub, pub.toAct);
    return;
  }
  // collect the street's bets
  for (const id of pub.order) pub.seats[id] = { ...pub.seats[id], bet: 0, acted: false };
  pub.currentBet = 0;
  pub.minRaise = BIG_BLIND;
  const deal = (k: number) => {
    for (let i = 0; i < k; i++) pub.board.push(draw(priv, rng));
  };
  const step = () => {
    if (pub.phase === 'preflop') {
      deal(3);
      pub.phase = 'flop';
    } else if (pub.phase === 'flop') {
      deal(1);
      pub.phase = 'turn';
    } else if (pub.phase === 'turn') {
      deal(1);
      pub.phase = 'river';
    } else pub.phase = 'showdown';
  };
  step();
  // nobody (or only one player) can still bet: run out the board
  while (pub.phase !== 'showdown' && canAct.length <= 1) step();
  if (pub.phase === 'showdown') return pokerFinish(pub, priv);
  // after the flop, the first player left of the button acts first (order[0] is the button)
  pub.toAct = pokerNextActor(pub, 0);
}

function pokerPay(pub: PokerPub, id: string, amount: number): number {
  const pay = Math.max(0, Math.min(amount, pub.chips[id]));
  pub.chips[id] -= pay;
  const s = pub.seats[id];
  pub.seats[id] = { ...s, bet: s.bet + pay, total: s.total + pay, allIn: pub.chips[id] === 0 };
  pub.pot += pay;
  return pay;
}

/* ------------------------------ apply ------------------------------ */

export function applyCasino(
  st: { pub: CasinoPub; priv: CasinoPriv },
  act: CasinoMove,
  by: string,
  players: Player[],
  opts: { host: boolean; override: boolean; rng: Rng },
): { pub: CasinoPub; priv: CasinoPriv } | null {
  const { host, override, rng } = opts;
  const pub = structuredClone(st.pub) as CasinoPub;
  const priv: CasinoPriv = { deck: st.priv.deck.slice(), hole: st.priv.hole ?? null, holes: st.priv.holes ? { ...st.priv.holes } : undefined };
  // on one shared phone (override) the move says whose bet it is
  const me = override ? ('id' in act && typeof act.id === 'string' ? act.id : null) : by;
  const mineOrOverride = (id: string | undefined) => override || (!!id && id === by);
  const players0 = players.map((p) => p.id);

  // anyone who is out of chips may buy back in
  if (act.a === 'rebuy') {
    const id = override ? act.id : by;
    if (!id || !players0.includes(id) || (pub.chips[id] ?? 0) >= 10) return null;
    pub.chips[id] = (pub.chips[id] ?? 0) + REBUY;
    return { pub, priv };
  }
  // new players who joined after the start get chips
  for (const id of players0) pub.chips[id] ??= CHIP_START;

  switch (pub.kind) {
    /* ------------------------------ Roulette ------------------------------ */
    case 'roulette': {
      if (act.a === 'rbet') {
        if (pub.phase !== 'bet' || !me || !players0.includes(me)) return null;
        const amt = Math.floor(act.amt);
        if (!(amt > 0) || amt > pub.chips[me]) return null;
        if (act.t === 'num' && !(Number.isInteger(act.n) && act.n! >= 0 && act.n! <= 36)) return null;
        const mine = pub.bets[me] ?? [];
        if (mine.length >= 12) return null;
        pub.chips[me] -= amt;
        pub.bets[me] = [...mine, { t: act.t, ...(act.t === 'num' ? { n: act.n } : {}), amt }];
        pub.ready = (pub.ready ?? []).filter((x) => x !== me); // changed your bets: not ready any more
        return { pub, priv };
      }
      if (act.a === 'rclear') {
        if (pub.phase !== 'bet' || !me) return null;
        for (const b of pub.bets[me] ?? []) pub.chips[me] += b.amt;
        delete pub.bets[me];
        pub.ready = (pub.ready ?? []).filter((x) => x !== me);
        return { pub, priv };
      }
      if (act.a === 'rready') {
        // ready / not ready; when everyone at the table is ready, the wheel spins by itself
        if (pub.phase !== 'bet' || !me || !players0.includes(me)) return null;
        const ready = pub.ready ?? [];
        pub.ready = ready.includes(me) ? ready.filter((x) => x !== me) : [...ready, me];
        const all = players0.every((id) => pub.ready.includes(id));
        if (all && Object.keys(pub.bets).length) rouletteSpin(pub, rng);
        return { pub, priv };
      }
      if (act.a === 'rnext') {
        // anyone may start the next round once the result is in
        if (pub.phase !== 'result') return null;
        pub.phase = 'bet';
        pub.bets = {};
        pub.wins = {};
        pub.ready = [];
        return { pub, priv };
      }
      if (!host) return null;
      if (act.a === 'rspin') {
        // the host can spin right away (e.g. someone left their phone)
        if (pub.phase !== 'bet' || !Object.keys(pub.bets).length) return null;
        rouletteSpin(pub, rng);
        return { pub, priv };
      }
      return null;
    }

    /* ------------------------------ Blackjack ------------------------------ */
    case 'blackjack': {
      const present = (pid: string) => players0.includes(pid);
      if (act.a === 'bjbet') {
        if (pub.phase !== 'bet' || !me || !present(me)) return null;
        const amt = Math.floor(act.amt);
        const prev = pub.bets[me] ?? 0;
        if (!(amt >= 0) || amt > pub.chips[me] + prev) return null;
        pub.chips[me] += prev - amt;
        if (amt > 0) pub.bets[me] = amt;
        else delete pub.bets[me];
        pub.ready = pub.ready.filter((x) => x !== me); // changed the bet: not ready any more
        return { pub, priv };
      }
      if (act.a === 'bjready') {
        // ready / not ready; the cards are dealt when everyone at the table is ready
        if (pub.phase !== 'bet' || !me || !present(me)) return null;
        pub.ready = pub.ready.includes(me) ? pub.ready.filter((x) => x !== me) : [...pub.ready, me];
        if (players0.every((pid) => pub.ready.includes(pid)) && players0.some((pid) => (pub.bets[pid] ?? 0) > 0)) bjDeal(pub, priv, rng, players0);
        return { pub, priv };
      }
      if (act.a === 'bjnext') {
        // anyone may open the betting for the next round once the results are in
        if (pub.phase !== 'done') return null;
        pub.phase = 'bet';
        pub.hands = {};
        pub.active = {};
        pub.insurance = {};
        pub.last = {};
        pub.dealer = [];
        pub.order = [];
        pub.ready = [];
        pub.holeDown = false;
        priv.hole = null;
        return { pub, priv };
      }
      if (act.a === 'bjdealer') {
        // the dealer's next step, run by the host's phone on a timer
        if (!host) return null;
        if (pub.phase === 'play' || pub.phase === 'insurance') {
          // someone left mid-round: carry on without them
          if (pub.phase === 'insurance' && pub.order.every((pid) => !present(pid) || pid in pub.insurance)) bjPeek(pub, priv);
          else if (pub.phase === 'play' && bjAllDone(pub, players0)) pub.phase = 'dealer';
          else return null;
          return { pub, priv };
        }
        if (pub.phase !== 'dealer') return null;
        bjDealerStep(pub, priv, rng);
        return { pub, priv };
      }
      if (act.a === 'bjins') {
        if (pub.phase !== 'insurance' || !me || !pub.order.includes(me) || me in pub.insurance) return null;
        const h = pub.hands[me][0];
        const cost = Math.floor(h.bet / 2);
        if (act.take && (cost < 1 || pub.chips[me] < cost)) return null;
        pub.insurance[me] = act.take ? cost : 0;
        if (act.take) {
          pub.chips[me] -= cost;
          pub.last[me] = 'ins';
        }
        if (pub.order.every((pid) => !present(pid) || pid in pub.insurance)) bjPeek(pub, priv);
        return { pub, priv };
      }
      if (pub.phase !== 'play' || !me || !pub.order.includes(me)) return null;
      const hands = pub.hands[me];
      const idx = pub.active[me] ?? 0;
      const h = hands[idx];
      if (!h || h.status !== 'playing') return null;
      if (act.a === 'hit') {
        h.cards.push(draw(priv, rng));
        const v = bjValue(h.cards).total;
        pub.last[me] = v > 21 ? 'bust' : 'hit';
        if (v > 21) h.status = 'bust';
        else if (v === 21) h.status = 'stand';
      } else if (act.a === 'stand') {
        h.status = 'stand';
        pub.last[me] = 'stand';
      } else if (act.a === 'double') {
        if (h.cards.length !== 2 || pub.chips[me] < h.bet) return null;
        pub.chips[me] -= h.bet;
        h.bet *= 2;
        h.doubled = true;
        h.cards.push(draw(priv, rng));
        h.status = bjValue(h.cards).total > 21 ? 'bust' : 'stand';
        pub.last[me] = h.status === 'bust' ? 'bust' : 'double';
      } else if (act.a === 'split') {
        if (!bjCanSplit(h, hands.length) || pub.chips[me] < h.bet) return null;
        pub.chips[me] -= h.bet;
        const aces = h.cards[0].rank === 'A';
        const second: BJHand = { cards: [h.cards[1], draw(priv, rng)], bet: h.bet, status: 'playing', doubled: false, split: true, result: null, payout: 0 };
        h.cards = [h.cards[0], draw(priv, rng)];
        h.split = true;
        // split Aces get one card each and stand
        for (const x of [h, second]) {
          if (aces || bjValue(x.cards).total === 21) x.status = 'stand';
        }
        hands.splice(idx + 1, 0, second);
        pub.last[me] = 'split';
      } else return null;
      // on to this player's next hand that still needs playing
      const next = hands.findIndex((x, i) => i >= idx && x.status === 'playing');
      pub.active[me] = next >= 0 ? next : hands.length - 1;
      if (bjAllDone(pub, players0)) pub.phase = 'dealer';
      return { pub, priv };
    }

    /* ------------------------------ Poker ------------------------------ */
    case 'poker': {
      if (act.a === 'pdeal') {
        if (!host || (pub.phase !== 'wait' && pub.phase !== 'showdown')) return null;
        const seated = players0.filter((id) => pub.chips[id] > 0);
        if (seated.length < 2) return null;
        priv.deck = fullDeck(rng);
        // the dealer button moves to the next player with chips
        let button = pub.hands === 0 ? pub.button % players0.length : (pub.button + 1) % players0.length;
        for (let k = 0; k < players0.length && !seated.includes(players0[button]); k++) button = (button + 1) % players0.length;
        const start = seated.indexOf(players0[button]);
        const order = [...seated.slice(start), ...seated.slice(0, start)]; // button first
        pub.order = order;
        pub.button = players0.indexOf(order[0]);
        pub.seats = Object.fromEntries(order.map((id) => [id, { bet: 0, total: 0, folded: false, allIn: false, acted: false }]));
        pub.board = [];
        pub.pot = 0;
        pub.winners = [];
        pub.shown = {};
        priv.holes = Object.fromEntries(order.map((id) => [id, [draw(priv, rng), draw(priv, rng)]]));
        pub.phase = 'preflop';
        pub.hands += 1;
        // blinds (heads-up: the button posts the small blind)
        const sbIdx = order.length === 2 ? 0 : 1;
        const bbIdx = (sbIdx + 1) % order.length;
        pokerPay(pub, order[sbIdx], SMALL_BLIND);
        pokerPay(pub, order[bbIdx], BIG_BLIND);
        pub.currentBet = Math.max(pub.seats[order[sbIdx]].bet, pub.seats[order[bbIdx]].bet);
        pub.minRaise = BIG_BLIND;
        pub.last = { id: order[bbIdx], a: 'bb', amt: pub.seats[order[bbIdx]].bet };
        pub.toAct = bbIdx;
        pub.toAct = pokerNextActor(pub, bbIdx);
        // everyone all-in from the blinds: straight to showdown
        if (order.filter((x) => !pub.seats[x].allIn).length <= 1 && order.every((x) => pub.seats[x].allIn || pub.seats[x].bet >= pub.currentBet)) pokerAdvance(pub, priv, rng);
        return { pub, priv };
      }
      if (!['preflop', 'flop', 'turn', 'river'].includes(pub.phase)) return null;
      const id = pub.order[pub.toAct];
      if (!mineOrOverride(id)) return null;
      const s = pub.seats[id];
      if (s.folded || s.allIn) return null;
      const toCall = pub.currentBet - s.bet;
      switch (act.a) {
        case 'fold':
          pub.seats[id] = { ...s, folded: true };
          pub.last = { id, a: 'fold', amt: 0 };
          break;
        case 'check':
          if (toCall !== 0) return null;
          pub.last = { id, a: 'check', amt: 0 };
          break;
        case 'call': {
          if (toCall <= 0) return null;
          const paid = pokerPay(pub, id, toCall);
          pub.last = { id, a: pub.seats[id].allIn ? 'allin' : 'call', amt: paid };
          break;
        }
        case 'raise':
        case 'allin': {
          const stack = pub.chips[id];
          const to = act.a === 'allin' ? s.bet + stack : Math.floor(act.to);
          if (!(to > pub.currentBet) || to - s.bet > stack) return null;
          const full = to - pub.currentBet >= pub.minRaise;
          if (!full && to - s.bet < stack) return null; // too small unless all-in
          pokerPay(pub, id, to - s.bet);
          if (full) pub.minRaise = to - pub.currentBet;
          pub.currentBet = to;
          // everyone else must act again
          for (const o of pub.order) if (o !== id) pub.seats[o] = { ...pub.seats[o], acted: false };
          pub.last = { id, a: pub.seats[id].allIn ? 'allin' : 'raise', amt: to };
          break;
        }
        default:
          return null;
      }
      pub.seats[id] = { ...pub.seats[id], acted: true };
      pokerAdvance(pub, priv, rng);
      return { pub, priv };
    }

    /* ------------------------------ Turn games ------------------------------ */
    case 'ccard': {
      if (act.a !== 'cc') return null;
      const turnId = pub.game === 'highcard' ? undefined : players[pub.turn % players.length]?.id;
      if (pub.game === 'highcard' ? !host : !mineOrOverride(turnId)) return null;
      const { kind: _k, ...rest } = pub;
      void _k;
      const next = casinoAct({ ...rest, deck: priv.deck }, act.move, players, rng);
      if (!next) return null;
      const { deck, ...nextRest } = next;
      return { pub: { kind: 'ccard', ...nextRest }, priv: { ...priv, deck } };
    }
  }
}

function bjDeal(pub: BlackjackPub, priv: CasinoPriv, rng: Rng, players0: string[]) {
  const order = players0.filter((id) => (pub.bets[id] ?? 0) > 0);
  priv.deck = fullDeck(rng);
  pub.hands = {};
  pub.active = {};
  pub.insurance = {};
  pub.last = {};
  // like at the table: one card each, the dealer's up card, a second card each, the hole card
  const first = order.map(() => draw(priv, rng));
  pub.dealer = [draw(priv, rng)];
  for (const [i, id] of order.entries()) {
    const cards = [first[i], draw(priv, rng)];
    const bj = bjValue(cards).total === 21;
    pub.hands[id] = [{ cards, bet: pub.bets[id], status: bj ? 'blackjack' : 'playing', doubled: false, result: null, payout: 0 }];
    pub.active[id] = 0;
    if (bj) pub.last[id] = 'bj';
  }
  priv.hole = draw(priv, rng);
  pub.holeDown = true;
  pub.order = order;
  pub.bets = {};
  pub.ready = [];
  const up = pub.dealer[0];
  if (up.rank === 'A') pub.phase = 'insurance';
  else if (bjCardValue(up) === 10) bjPeek(pub, priv);
  else {
    pub.phase = 'play';
    if (bjAllDone(pub, order)) pub.phase = 'dealer';
  }
}

/** The dealer checks the hole card for blackjack (up card Ace or 10). */
function bjPeek(pub: BlackjackPub, priv: CasinoPriv) {
  const hole = priv.hole;
  if (hole && bjValue([pub.dealer[0], hole]).total === 21) {
    // dealer blackjack: show it and settle straight away
    pub.dealer.push(hole);
    priv.hole = null;
    pub.holeDown = false;
    bjSettle(pub);
    return;
  }
  pub.phase = 'play';
  if (bjAllDone(pub, pub.order)) pub.phase = 'dealer';
}

function bjAllDone(pub: BlackjackPub, present: string[]) {
  return pub.order.every((id) => !present.includes(id) || pub.hands[id].every((h) => h.status !== 'playing'));
}

/** One dealer step: reveal the hole card, draw one card, or settle. */
function bjDealerStep(pub: BlackjackPub, priv: CasinoPriv, rng: Rng) {
  if (priv.hole) {
    pub.dealer.push(priv.hole);
    priv.hole = null;
    pub.holeDown = false;
    return;
  }
  // the dealer only draws if someone still has a hand that could win
  const anyLive = pub.order.some((id) => pub.hands[id].some((h) => h.status === 'stand'));
  if (anyLive && bjValue(pub.dealer).total < 17) {
    pub.dealer.push(draw(priv, rng));
    return;
  }
  bjSettle(pub);
}

function bjSettle(pub: BlackjackPub) {
  const d = bjValue(pub.dealer).total;
  const dealerBJ = pub.dealer.length === 2 && d === 21;
  for (const id of pub.order) {
    // insurance pays 2:1 when the dealer has blackjack
    const ins = pub.insurance[id] ?? 0;
    if (ins > 0 && dealerBJ) pub.chips[id] = (pub.chips[id] ?? 0) + ins * 3;
    for (const h of pub.hands[id]) {
      const v = bjValue(h.cards).total;
      let result: BJHand['result'];
      let payout = 0;
      if (h.status === 'blackjack') {
        result = dealerBJ ? 'push' : 'bj';
        payout = dealerBJ ? h.bet : Math.floor(h.bet * 2.5);
      } else if (h.status === 'bust') result = 'lose';
      else if (dealerBJ) result = 'lose';
      else if (d > 21 || v > d) {
        result = 'win';
        payout = h.bet * 2;
      } else if (v === d) {
        result = 'push';
        payout = h.bet;
      } else result = 'lose';
      // a hand that was still being played (player left) just loses its bet
      if (h.status === 'playing') {
        result = 'lose';
        payout = 0;
      }
      h.result = result;
      h.payout = payout;
      pub.chips[id] = (pub.chips[id] ?? 0) + payout;
    }
  }
  pub.phase = 'done';
  pub.rounds += 1;
}

/** What one player may see privately (poker hole cards). */
export function casinoPrivate(st: { pub: CasinoPub; priv: CasinoPriv }, id: string): { holes: PlayingCard[] } | null {
  if (st.pub.kind !== 'poker') return null;
  const h = st.priv.holes?.[id];
  return h ? { holes: h } : null;
}

/* ------------------------- network validation ------------------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const RANKS = new Set(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
const SUITS = new Set(['♠', '♥', '♦', '♣']);
const card = (c: unknown) => isObj(c) && RANKS.has(c.rank as string) && SUITS.has(c.suit as string);
const cards = (v: unknown, max: number) => Array.isArray(v) && v.length <= max && v.every(card);
const idMap = (v: unknown, check: (x: unknown) => boolean, max = 32) => isObj(v) && Object.keys(v).length <= max && Object.entries(v).every(([k, x]) => k.length <= 64 && check(x));
const chipMap = (v: unknown) => idMap(v, (x) => int(x, 0, 1e9));
const R_TYPES = new Set(['red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3', 'num']);

export function validCasinoPub(v: unknown): CasinoPub | null {
  if (!isObj(v) || !chipMap(v.chips)) return null;
  switch (v.kind) {
    case 'roulette':
      if (!['bet', 'result'].includes(v.phase as string) || !(v.result === null || int(v.result, 0, 36)) || !chipMap(v.wins)) return null;
      if (!idMap(v.bets, (b) => Array.isArray(b) && b.length <= 12 && b.every((x) => isObj(x) && R_TYPES.has(x.t as string) && int(x.amt, 1, 1e9) && (x.n === undefined || int(x.n, 0, 36))))) return null;
      if (!Array.isArray(v.history) || v.history.length > 10 || !v.history.every((n) => int(n, 0, 36)) || !int(v.spins, 0, 1e7)) return null;
      if (v.ready === undefined) v.ready = [];
      if (!Array.isArray(v.ready) || v.ready.length > 32 || !v.ready.every((x) => typeof x === 'string' && x.length <= 64)) return null;
      return v as unknown as RoulettePub;
    case 'blackjack': {
      if (!['bet', 'insurance', 'play', 'dealer', 'done'].includes(v.phase as string) || !chipMap(v.bets) || !cards(v.dealer, 12) || !int(v.rounds, 0, 1e7) || typeof v.holeDown !== 'boolean') return null;
      if (!Array.isArray(v.order) || v.order.length > 16 || !v.order.every((x) => typeof x === 'string' && x.length <= 64)) return null;
      if (!Array.isArray(v.ready) || v.ready.length > 32 || !v.ready.every((x) => typeof x === 'string' && x.length <= 64)) return null;
      if (!chipMap(v.insurance) || !idMap(v.active, (x) => int(x, 0, 8)) || !idMap(v.last, (x) => ['hit', 'stand', 'double', 'split', 'bust', 'bj', 'ins'].includes(x as string))) return null;
      const hand = (h: unknown) => isObj(h) && cards(h.cards, 12) && int(h.bet, 0, 1e9) && ['playing', 'stand', 'bust', 'blackjack'].includes(h.status as string) && int(h.payout, 0, 1e9) && (h.result === null || ['win', 'lose', 'push', 'bj'].includes(h.result as string));
      if (!idMap(v.hands, (hs) => Array.isArray(hs) && hs.length >= 1 && hs.length <= 4 && hs.every(hand))) return null;
      return v as unknown as BlackjackPub;
    }
    case 'poker':
      if (!['wait', 'preflop', 'flop', 'turn', 'river', 'showdown'].includes(v.phase as string) || !cards(v.board, 5)) return null;
      if (!Array.isArray(v.order) || v.order.length > 16 || !v.order.every((x) => typeof x === 'string' && x.length <= 64)) return null;
      if (!idMap(v.seats, (s) => isObj(s) && int(s.bet, 0, 1e9) && int(s.total, 0, 1e9))) return null;
      if (!int(v.button, 0, 64) || !int(v.toAct, 0, 64) || !int(v.currentBet, 0, 1e9) || !int(v.minRaise, 0, 1e9) || !int(v.pot, 0, 1e10) || !int(v.hands, 0, 1e7)) return null;
      if (!Array.isArray(v.winners) || v.winners.length > 16 || !v.winners.every((w) => isObj(w) && typeof w.id === 'string' && int(w.amount, 0, 1e10) && int(w.cat, -1, 8))) return null;
      if (!idMap(v.shown, (c) => cards(c, 2))) return null;
      return v as unknown as PokerPub;
    case 'ccard':
      if (!['updown', 'redblack', 'oddeven', 'highcard'].includes(v.game as string) || !['bet', 'guess', 'won', 'lost', 'done', 'deal'].includes(v.phase as string)) return null;
      if (!int(v.turn, 0, 64) || !int(v.bet, 0, 1e9) || !int(v.pending, 0, 1e10) || !(v.card === null || card(v.card)) || !(v.revealed === null || card(v.revealed))) return null;
      if (!idMap(v.hands, card) || !int(v.pot, 0, 1e10) || !Array.isArray(v.winners)) return null;
      return v as unknown as CTurnPub;
    default:
      return null;
  }
}

const CC_MOVES = new Set(['bet', 'guess', 'collect', 'double', 'next', 'deal']);
const CC_CHOICES = new Set(['up', 'down', 'red', 'black', 'odd', 'even']);

export function validCasinoMove(v: unknown): CasinoMove | null {
  if (!isObj(v)) return null;
  switch (v.a) {
    case 'rbet':
      return R_TYPES.has(v.t as string) && int(v.amt, 1, 1e9) && (v.t !== 'num' || int(v.n, 0, 36)) ? { a: 'rbet', t: v.t as RBetType, ...(v.t === 'num' ? { n: v.n as number } : {}), amt: v.amt as number } : null;
    case 'bjbet':
      return int(v.amt, 0, 1e9) ? { a: 'bjbet', amt: v.amt as number } : null;
    case 'bjins':
      return typeof v.take === 'boolean' ? { a: 'bjins', take: v.take } : null;
    case 'bjready':
    case 'bjnext':
    case 'split':
      return { a: v.a };
    case 'raise':
      return int(v.to, 1, 1e10) ? { a: 'raise', to: v.to as number } : null;
    case 'rclear':
    case 'rready':
    case 'rnext':
    case 'hit':
    case 'stand':
    case 'double':
    case 'fold':
    case 'check':
    case 'call':
    case 'allin':
      return { a: v.a };
    case 'rebuy':
      return { a: 'rebuy' };
    case 'cc': {
      const m = v.move;
      if (!isObj(m) || !CC_MOVES.has(m.a as string) || m.a === 'deal') return null;
      if (m.a === 'bet') return int(m.amount, 1, 1e9) ? { a: 'cc', move: { a: 'bet', amount: m.amount as number } } : null;
      if (m.a === 'guess') return CC_CHOICES.has(m.choice as string) ? { a: 'cc', move: { a: 'guess', choice: m.choice as 'up' } } : null;
      return { a: 'cc', move: { a: m.a as 'collect' } };
    }
    default:
      return null; // spins, deals and next rounds are host-only
  }
}

export const isRedCard = isRed;
