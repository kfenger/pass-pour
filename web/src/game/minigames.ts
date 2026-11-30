/**
 * Pure, language-independent logic for the table games (Three Man, Ride the
 * Bus, Horse Race, Higher or Lower, Ring of Fire). The same code runs on a
 * single phone and on the host's phone in an online room.
 *
 * State is split in two: `pub` is shown to everyone (and broadcast online),
 * `priv` holds hidden information (the deck, face-down cards) that only the
 * device running the game knows.
 *
 * Turns are strict: an action is accepted only from the player whose turn it
 * is. `HOST` is the override actor: a single phone (everyone shares it) or the
 * room host deliberately acting for a player who left their phone.
 */
import type { ModeId, Player } from './types';
import { fullDeck, rankValue, type PlayingCard } from './engine';
import { cryptoRng, randInt, type Rng } from './random';

export type MiniKind = 'dice' | 'bus' | 'horse' | 'hl' | 'kings';

export const MINI_OF: Partial<Record<ModeId, MiniKind>> = {
  dice: 'dice',
  bus: 'bus',
  horse: 'horse',
  'higher-lower': 'hl',
  kings: 'kings',
};

export const BUS_ROWS = 5;
export const HORSE_FINISH = 7;
export const RING_SIZE = 52;
export const SUIT_LIST = ['♠', '♥', '♦', '♣'] as const;

export type DrinkWhy = 'seven' | 'eleven' | 'three' | 'nine' | 'bus' | 'horse' | 'nobody' | 'wrong' | 'same' | 'me' | 'king4' | 'ring' | 'refuse' | 'vote' | 'wyr';

export interface Drink {
  id: string;
  n: number;
  chug?: boolean;
  why: DrinkWhy;
}

/** Display events; the UI turns them into text in the right language. */
export interface MiniEvent {
  k: 'newThree' | 'three' | 'seven' | 'eleven' | 'nine' | 'double' | 'nothing' | 'again';
  p?: string;
  /** player id the event concerns (who drinks) */
  id?: string;
  n?: number;
}

export interface DicePub {
  kind: 'dice';
  d: [number, number];
  roller: number;
  threeMan: string | null;
  events: MiniEvent[];
  pass: boolean;
  rolls: number;
}
export interface BusPub {
  kind: 'bus';
  /** 'pick': everyone draws a card, lowest rides. 'ride': the rider plays the pyramid. */
  phase: 'pick' | 'ride';
  /** pick phase: player id → card they drew */
  picks: Record<string, PlayingCard>;
  /** pick phase: players still in the draw (ties redraw) */
  contenders: string[];
  pickRound: number;
  /** revealed pyramid cards; null = still face down */
  up: (PlayingCard | null)[][];
  row: number;
  rider: number;
  status: 'play' | 'bust' | 'off';
  bust: [number, number] | null;
  deals: number;
}
export interface HorsePub {
  kind: 'horse';
  /** player id → suit index */
  bets: Record<string, number>;
  pos: number[];
  phase: 'bets' | 'race' | 'done';
  last: PlayingCard | null;
  winner: number | null;
  losers: { id: string; n: number }[];
  backers: string[];
  races: number;
}
export interface HlPub {
  kind: 'hl';
  card: PlayingCard;
  /** every card in this player's round, so everyone can count */
  round: PlayingCard[];
  streak: number;
  turn: number;
  result: 'correct' | 'wrong' | 'same' | 'passed' | null;
  /** player who just played (for the round summary) */
  last: string | null;
  pen: number;
  flips: number;
  /** the round is over; the next player starts a new one */
  over: boolean;
}
export interface PileCard {
  c: PlayingCard;
  /** ring slot it came from */
  s: number;
  /** rotation / offset on the pile */
  r: number;
  x: number;
  y: number;
}
export interface KingsPub {
  kind: 'kings';
  /** 52 chars, '1' = card still in the ring */
  ring: string;
  /** drawn cards stacked in the middle (latest last) */
  pile: PileCard[];
  kings: number;
  turn: number;
  count: number;
  event: 'king4' | 'ring' | null;
  breaker: string | null;
  /** who drew the latest card */
  drawer: string | null;
  round: number;
}
export type MiniPub = DicePub | BusPub | HorsePub | HlPub | KingsPub;

export interface MiniPriv {
  deck: PlayingCard[];
  hidden?: PlayingCard[][];
  /** Ring of Fire: the face-down card in each ring slot */
  slots?: PlayingCard[];
}
export interface MiniState {
  pub: MiniPub;
  priv: MiniPriv;
}

export type MiniAction =
  | { a: 'roll' }
  | { a: 'pick'; id?: string }
  | { a: 'flip'; r: number; i: number }
  | { a: 'retry' }
  | { a: 'newRound' }
  | { a: 'bet'; suit: number; id?: string }
  | { a: 'start' }
  | { a: 'tick' }
  | { a: 'newRace' }
  | { a: 'guess'; dir: 'up' | 'down' }
  | { a: 'pass' }
  | { a: 'draw'; slot: number }
  | { a: 'broke'; id?: string }
  | { a: 'newDeck' };

/** Override actor: one shared phone, or the room host acting for an absent player. */
export const HOST = 'host';

export interface ApplyOpts {
  /** the actor is the room host (may run host-only steps like starting the race) */
  host?: boolean;
  rng?: Rng;
}

const isFace = (c: PlayingCard) => c.rank === 'J' || c.rank === 'Q' || c.rank === 'K' || c.rank === 'A';

function deal(priv: MiniPriv, rng: Rng): PlayingCard {
  if (priv.deck.length === 0) priv.deck = fullDeck(rng);
  return priv.deck.pop()!;
}

const at = <T>(list: T[], i: number): T => list[((i % list.length) + list.length) % list.length];
const start = (players: Player[], rng: Rng) => (players.length ? randInt(rng, players.length) : 0);

function pyramid(priv: MiniPriv, rng: Rng) {
  priv.hidden = Array.from({ length: BUS_ROWS }, (_, r) => Array.from({ length: BUS_ROWS - r }, () => deal(priv, rng)));
  return priv.hidden.map((row) => row.map(() => null as PlayingCard | null));
}

export function initMini(kind: MiniKind, players: Player[], rng: Rng = cryptoRng): MiniState {
  const priv: MiniPriv = { deck: fullDeck(rng) };
  switch (kind) {
    case 'dice':
      return { priv, pub: { kind, d: [1, 1], roller: start(players, rng), threeMan: null, events: [], pass: false, rolls: 0 } };
    case 'bus':
      return {
        priv,
        pub: {
          kind, phase: 'pick', picks: {}, contenders: players.map((p) => p.id), pickRound: 1,
          up: pyramid(priv, rng), row: 0, rider: 0, status: 'play', bust: null, deals: 1,
        },
      };
    case 'horse':
      return {
        priv,
        pub: { kind, bets: Object.fromEntries(players.map((p, i) => [p.id, i % 4])), pos: [0, 0, 0, 0], phase: 'bets', last: null, winner: null, losers: [], backers: [], races: 0 },
      };
    case 'hl': {
      const card = deal(priv, rng);
      return { priv, pub: { kind, card, round: [card], streak: 0, turn: start(players, rng), result: null, last: null, pen: 0, flips: 0, over: false } };
    }
    case 'kings':
      priv.slots = fullDeck(rng);
      return { priv, pub: { kind, ring: '1'.repeat(RING_SIZE), pile: [], kings: 0, turn: start(players, rng), count: 0, event: null, breaker: null, drawer: null, round: 1 } };
  }
}

/** The player who must act now (null when nobody in particular). */
export function turnPlayer(pub: MiniPub, players: Player[]): Player | null {
  if (!players.length) return null;
  switch (pub.kind) {
    case 'dice':
      return at(players, pub.pass ? pub.roller + 1 : pub.roller);
    case 'bus':
      return pub.phase === 'ride' ? at(players, pub.rider) : null;
    case 'hl':
      return at(players, pub.turn);
    case 'kings':
      return at(players, pub.turn);
    default:
      return null;
  }
}

export const ringLeft = (pub: KingsPub) => pub.ring.split('').filter((c) => c === '1').length;

/**
 * Apply an action. Returns null when the action is not allowed (not your
 * turn, wrong phase, bad input) — online, this is how cheating is dropped.
 */
export function applyMini(st: MiniState, act: MiniAction, by: string, players: Player[], opts: ApplyOpts = {}): { st: MiniState; drinks: Drink[] } | null {
  const rng = opts.rng ?? cryptoRng;
  const override = by === HOST;
  const host = override || !!opts.host;
  const priv: MiniPriv = { deck: st.priv.deck.slice(), hidden: st.priv.hidden?.map((r) => r.slice()), slots: st.priv.slots?.slice() };
  const drinks: Drink[] = [];
  const n = players.length;
  const mine = (p: Player | null) => override || (!!p && p.id === by);
  const pub = st.pub;

  switch (pub.kind) {
    /* ---------------- Three Man ---------------- */
    case 'dice': {
      if (act.a !== 'roll' || n === 0) return null;
      const r = pub.pass ? (pub.roller + 1) % n : pub.roller;
      if (!mine(at(players, r))) return null;
      const d1 = 1 + randInt(rng, 6);
      const d2 = 1 + randInt(rng, 6);
      const me = at(players, r);
      const left = at(players, r + 1);
      const right = at(players, r - 1);
      const sum = d1 + d2;
      const events: MiniEvent[] = [];
      let threeMan = pub.threeMan && players.some((p) => p.id === pub.threeMan) ? pub.threeMan : null;
      const threes = (d1 === 3 ? 1 : 0) + (d2 === 3 ? 1 : 0);
      if (threes) {
        if (!threeMan) {
          threeMan = me.id;
          events.push({ k: 'newThree', p: me.name, id: me.id });
        } else {
          const tm = players.find((p) => p.id === threeMan)!;
          drinks.push({ id: tm.id, n: threes, why: 'three' });
          events.push({ k: 'three', p: tm.name, id: tm.id, n: threes });
        }
      }
      if (sum === 7) {
        drinks.push({ id: left.id, n: 1, why: 'seven' });
        events.push({ k: 'seven', p: left.name, id: left.id });
      }
      if (sum === 11) {
        drinks.push({ id: right.id, n: 1, why: 'eleven' });
        events.push({ k: 'eleven', p: right.name, id: right.id });
      }
      if (sum === 9) {
        for (const p of players) drinks.push({ id: p.id, n: 1, why: 'nine' });
        events.push({ k: 'nine' });
      }
      if (d1 === d2) events.push({ k: 'double', p: me.name, id: me.id, n: d1 });
      const pass = events.length === 0;
      events.push(pass ? { k: 'nothing', p: at(players, r + 1).name, id: at(players, r + 1).id } : { k: 'again', p: me.name, id: me.id });
      return { st: { priv, pub: { ...pub, d: [d1, d2], roller: r, threeMan, events, pass, rolls: pub.rolls + 1 } }, drinks };
    }

    /* ---------------- Ride the Bus ---------------- */
    case 'bus': {
      if (pub.phase === 'pick') {
        if (act.a !== 'pick') return null;
        const id = override ? act.id : by;
        if (!id || !pub.contenders.includes(id) || pub.picks[id]) return null;
        const picks = { ...pub.picks, [id]: deal(priv, rng) };
        // everyone still in the draw has drawn → lowest card rides (A is lowest)
        if (pub.contenders.every((c) => picks[c])) {
          const low = Math.min(...pub.contenders.map((c) => rankValue(picks[c])));
          const lowest = pub.contenders.filter((c) => rankValue(picks[c]) === low);
          if (lowest.length > 1) {
            // tie: only the tied players draw again
            const kept = Object.fromEntries(Object.entries(picks).filter(([k]) => !lowest.includes(k)));
            return { st: { priv, pub: { ...pub, picks: kept, contenders: lowest, pickRound: pub.pickRound + 1 } }, drinks };
          }
          const rider = Math.max(0, players.findIndex((p) => p.id === lowest[0]));
          return { st: { priv, pub: { ...pub, picks, phase: 'ride', rider, up: pyramid(priv, rng), row: 0, status: 'play', bust: null, deals: pub.deals + 1 } }, drinks };
        }
        return { st: { priv, pub: { ...pub, picks } }, drinks };
      }
      const rider = n ? at(players, pub.rider) : null;
      if (!mine(rider)) return null;
      if (act.a === 'flip') {
        const { r, i } = act;
        if (pub.status !== 'play' || r !== pub.row || !Number.isInteger(i) || i < 0 || i >= BUS_ROWS - r || pub.up[r][i]) return null;
        const card = priv.hidden![r][i];
        const up = pub.up.map((row) => row.slice());
        up[r][i] = card;
        if (isFace(card)) {
          if (rider) drinks.push({ id: rider.id, n: r + 1, why: 'bus' });
          return { st: { priv, pub: { ...pub, up, status: 'bust', bust: [r, i] } }, drinks };
        }
        const row = r + 1;
        return { st: { priv, pub: { ...pub, up, row, status: row >= BUS_ROWS ? 'off' : 'play', bust: null } }, drinks };
      }
      if (act.a === 'retry') {
        if (pub.status !== 'bust') return null;
        // flipped cards are replaced with new face-down cards; start again at the bottom
        const up = pub.up.map((row, r) =>
          row.map((c, i) => {
            if (c) priv.hidden![r][i] = deal(priv, rng);
            return null;
          }),
        );
        return { st: { priv, pub: { ...pub, up, row: 0, status: 'play', bust: null, deals: pub.deals + 1 } }, drinks };
      }
      if (act.a === 'newRound') {
        if (pub.status !== 'off') return null;
        return { st: { priv, pub: { ...pub, phase: 'pick', picks: {}, contenders: players.map((p) => p.id), pickRound: pub.pickRound + 1 } }, drinks };
      }
      return null;
    }

    /* ---------------- Horse Race ---------------- */
    case 'horse': {
      if (act.a === 'bet') {
        if (pub.phase !== 'bets' || !Number.isInteger(act.suit) || act.suit < 0 || act.suit > 3) return null;
        const id = override ? act.id : by;
        if (!id || !players.some((p) => p.id === id)) return null;
        return { st: { priv, pub: { ...pub, bets: { ...pub.bets, [id]: act.suit } } }, drinks };
      }
      if (!host) return null; // only the host runs the race
      if (act.a === 'start') {
        if (pub.phase === 'race') return null;
        const bets = { ...pub.bets };
        players.forEach((p, i) => (bets[p.id] ??= i % 4));
        priv.deck = fullDeck(rng);
        return { st: { priv, pub: { ...pub, bets, pos: [0, 0, 0, 0], phase: 'race', last: null, winner: null, losers: [], backers: [], races: pub.races + 1 } }, drinks };
      }
      if (act.a === 'tick') {
        if (pub.phase !== 'race') return null;
        const card = deal(priv, rng);
        const s = SUIT_LIST.indexOf(card.suit);
        const pos = pub.pos.slice();
        pos[s] += 1;
        if (pos[s] < HORSE_FINISH) return { st: { priv, pub: { ...pub, pos, last: card } }, drinks };
        const losers: { id: string; n: number }[] = [];
        const backers: string[] = [];
        for (const p of players) {
          const bet = pub.bets[p.id] ?? 0;
          if (bet === s) backers.push(p.id);
          else losers.push({ id: p.id, n: Math.min(5, Math.max(1, HORSE_FINISH - pos[bet])) });
        }
        for (const l of losers) drinks.push({ id: l.id, n: l.n, why: 'horse' });
        if (!backers.length) for (const p of players) drinks.push({ id: p.id, n: 1, why: 'nobody' });
        return { st: { priv, pub: { ...pub, pos, last: card, phase: 'done', winner: s, losers, backers } }, drinks };
      }
      if (act.a === 'newRace') {
        if (pub.phase !== 'done') return null;
        return { st: { priv, pub: { ...pub, phase: 'bets', pos: [0, 0, 0, 0], last: null, winner: null, losers: [], backers: [] } }, drinks };
      }
      return null;
    }

    /* ---------------- Higher or Lower ---------------- */
    case 'hl': {
      const me = n ? at(players, pub.turn) : null;
      if (!mine(me)) return null;
      const nextTurn = n ? (pub.turn + 1) % n : 0;
      if (act.a === 'newRound') {
        if (!pub.over) return null;
        const card = deal(priv, rng);
        return { st: { priv, pub: { ...pub, card, round: [card], streak: 0, result: null, pen: 0, over: false } }, drinks };
      }
      if (pub.over) return null;
      if (act.a === 'guess') {
        if (act.dir !== 'up' && act.dir !== 'down') return null;
        const next = deal(priv, rng);
        const diff = rankValue(next) - rankValue(pub.card);
        const round = [...pub.round, next].slice(-20);
        if (diff === 0) {
          for (const p of players) drinks.push({ id: p.id, n: 1, why: 'same' });
          return { st: { priv, pub: { ...pub, card: next, round, result: 'same', pen: 1, last: me?.id ?? null, flips: pub.flips + 1 } }, drinks };
        }
        if (diff > 0 === (act.dir === 'up')) {
          return { st: { priv, pub: { ...pub, card: next, round, streak: pub.streak + 1, result: 'correct', pen: 0, last: me?.id ?? null, flips: pub.flips + 1 } }, drinks };
        }
        // wrong: drink your streak, the round is over, next player's turn
        const pen = Math.max(1, pub.streak);
        if (me) drinks.push({ id: me.id, n: pen, why: 'wrong' });
        return { st: { priv, pub: { ...pub, card: next, round, streak: 0, result: 'wrong', pen, last: me?.id ?? null, flips: pub.flips + 1, over: true, turn: nextTurn } }, drinks };
      }
      if (act.a === 'pass') {
        return { st: { priv, pub: { ...pub, result: 'passed', pen: 0, last: me?.id ?? null, over: true, turn: nextTurn } }, drinks };
      }
      return null;
    }

    /* ---------------- Ring of Fire ---------------- */
    case 'kings': {
      const left = ringLeft(pub);
      if (act.a === 'broke') {
        // Self-report on your own phone, or the host marks who broke the ring.
        const id = override ? act.id : by;
        if (!id || !players.some((p) => p.id === id) || left === 0 || pub.kings >= 4) return null;
        drinks.push({ id, n: 1, chug: true, why: 'ring' });
        return { st: { priv, pub: { ...pub, event: 'ring', breaker: id } }, drinks };
      }
      if (act.a === 'newDeck') {
        if (!(left === 0 || pub.kings >= 4)) return null;
        const drawer = n ? at(players, pub.turn) : null;
        if (!host && !mine(drawer)) return null;
        priv.slots = fullDeck(rng);
        return { st: { priv, pub: { ...pub, ring: '1'.repeat(RING_SIZE), pile: [], kings: 0, event: null, breaker: null, drawer: null, round: pub.round + 1 } }, drinks };
      }
      if (act.a !== 'draw') return null;
      const drawer = n ? at(players, pub.turn) : null;
      if (!mine(drawer)) return null;
      const s = act.slot;
      if (!Number.isInteger(s) || s < 0 || s >= RING_SIZE || pub.ring[s] !== '1' || pub.kings >= 4) return null;
      const card = priv.slots![s];
      const ring = pub.ring.slice(0, s) + '0' + pub.ring.slice(s + 1);
      const kings = pub.kings + (card.rank === 'K' ? 1 : 0);
      if (drawer && card.rank === '3') drinks.push({ id: drawer.id, n: 2, why: 'me' });
      const fourth = kings === 4 && card.rank === 'K';
      if (drawer && fourth) drinks.push({ id: drawer.id, n: 1, chug: true, why: 'king4' });
      const top: PileCard = { c: card, s, r: Math.round(rng() * 50 - 25), x: Math.round(rng() * 24 - 12), y: Math.round(rng() * 16 - 8) };
      return {
        st: {
          priv,
          pub: {
            ...pub, ring, pile: [...pub.pile, top].slice(-8), kings, count: pub.count + 1,
            turn: n ? (pub.turn + 1) % n : 0, event: fourth ? 'king4' : null, breaker: null, drawer: drawer?.id ?? null,
          },
        },
        drinks,
      };
    }
  }
}

/* ------------------------- network validation ------------------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const RANKS = new Set(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
const SUITS = new Set<string>(SUIT_LIST);
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const str = (v: unknown, max = 64) => typeof v === 'string' && v.length <= max;

function card(v: unknown): PlayingCard | null {
  return isObj(v) && typeof v.rank === 'string' && RANKS.has(v.rank) && typeof v.suit === 'string' && SUITS.has(v.suit) ? ({ rank: v.rank, suit: v.suit } as PlayingCard) : null;
}
const cardOrNull = (v: unknown) => (v === null ? true : !!card(v));

/** Strictly validate a public mini-game state received from the room host. */
export function validMiniPub(v: unknown): MiniPub | null {
  if (!isObj(v)) return null;
  switch (v.kind) {
    case 'dice': {
      const d = v.d;
      const events = v.events;
      if (!Array.isArray(d) || d.length !== 2 || !int(d[0], 1, 6) || !int(d[1], 1, 6)) return null;
      if (!int(v.roller, 0, 64) || !(v.threeMan === null || str(v.threeMan)) || !int(v.rolls, 0, 1e7)) return null;
      if (!Array.isArray(events) || events.length > 8) return null;
      const ev: MiniEvent[] = [];
      for (const e of events) {
        if (!isObj(e) || !['newThree', 'three', 'seven', 'eleven', 'nine', 'double', 'nothing', 'again'].includes(e.k as string)) return null;
        ev.push({ k: e.k as MiniEvent['k'], ...(str(e.p, 40) ? { p: e.p as string } : {}), ...(str(e.id) ? { id: e.id as string } : {}), ...(int(e.n, 0, 12) ? { n: e.n as number } : {}) });
      }
      return { kind: 'dice', d: [d[0], d[1]], roller: v.roller as number, threeMan: v.threeMan as string | null, events: ev, pass: v.pass === true, rolls: v.rolls as number };
    }
    case 'bus': {
      const up = v.up;
      if (!Array.isArray(up) || up.length !== BUS_ROWS) return null;
      for (let r = 0; r < BUS_ROWS; r++) {
        const row = up[r];
        if (!Array.isArray(row) || row.length !== BUS_ROWS - r || !row.every(cardOrNull)) return null;
      }
      if (v.phase !== 'pick' && v.phase !== 'ride') return null;
      if (!isObj(v.picks) || Object.keys(v.picks).length > 32) return null;
      const picks: Record<string, PlayingCard> = {};
      for (const [k, c] of Object.entries(v.picks)) {
        const pc = card(c);
        if (!str(k) || !pc) return null;
        picks[k] = pc;
      }
      if (!Array.isArray(v.contenders) || v.contenders.length > 32 || !v.contenders.every((c) => str(c))) return null;
      if (!int(v.pickRound, 0, 1e7) || !int(v.row, 0, BUS_ROWS) || !int(v.rider, 0, 64) || !['play', 'bust', 'off'].includes(v.status as string) || !int(v.deals, 0, 1e7)) return null;
      const bust = v.bust === null ? null : Array.isArray(v.bust) && v.bust.length === 2 && int(v.bust[0], 0, 4) && int(v.bust[1], 0, 4) ? (v.bust as [number, number]) : undefined;
      if (bust === undefined) return null;
      return {
        kind: 'bus', phase: v.phase, picks, contenders: v.contenders as string[], pickRound: v.pickRound as number,
        up: up as (PlayingCard | null)[][], row: v.row as number, rider: v.rider as number, status: v.status as BusPub['status'], bust, deals: v.deals as number,
      };
    }
    case 'horse': {
      if (!isObj(v.bets) || Object.keys(v.bets).length > 32 || !Object.entries(v.bets).every(([k, s]) => str(k) && int(s, 0, 3))) return null;
      if (!Array.isArray(v.pos) || v.pos.length !== 4 || !v.pos.every((p) => int(p, 0, HORSE_FINISH))) return null;
      if (!['bets', 'race', 'done'].includes(v.phase as string) || !cardOrNull(v.last) || !(v.winner === null || int(v.winner, 0, 3))) return null;
      if (!Array.isArray(v.losers) || v.losers.length > 32 || !v.losers.every((l) => isObj(l) && str(l.id) && int(l.n, 0, 10))) return null;
      if (!Array.isArray(v.backers) || v.backers.length > 32 || !v.backers.every((b) => str(b)) || !int(v.races, 0, 1e7)) return null;
      return {
        kind: 'horse', bets: v.bets as Record<string, number>, pos: v.pos as number[], phase: v.phase as HorsePub['phase'], last: v.last as PlayingCard | null,
        winner: v.winner as number | null, losers: v.losers as { id: string; n: number }[], backers: v.backers as string[], races: v.races as number,
      };
    }
    case 'hl': {
      const c = card(v.card);
      if (!c || !Array.isArray(v.round) || v.round.length > 20 || !v.round.every((x) => !!card(x))) return null;
      if (!int(v.streak, 0, 1e4) || !int(v.turn, 0, 64) || !int(v.pen, 0, 1e4) || !int(v.flips, 0, 1e7) || !(v.last === null || str(v.last))) return null;
      if (!(v.result === null || ['correct', 'wrong', 'same', 'passed'].includes(v.result as string))) return null;
      return {
        kind: 'hl', card: c, round: (v.round as unknown[]).map((x) => card(x)!), streak: v.streak as number, turn: v.turn as number,
        result: v.result as HlPub['result'], last: v.last as string | null, pen: v.pen as number, flips: v.flips as number, over: v.over === true,
      };
    }
    case 'kings': {
      if (typeof v.ring !== 'string' || !/^[01]{52}$/.test(v.ring)) return null;
      if (!Array.isArray(v.pile) || v.pile.length > 8) return null;
      const pile: PileCard[] = [];
      for (const p of v.pile) {
        const c = isObj(p) ? card(p.c) : null;
        if (!c || !isObj(p) || !int(p.s, 0, 51) || !int(p.r, -45, 45) || !int(p.x, -20, 20) || !int(p.y, -20, 20)) return null;
        pile.push({ c, s: p.s as number, r: p.r as number, x: p.x as number, y: p.y as number });
      }
      if (!int(v.kings, 0, 4) || !int(v.turn, 0, 64) || !int(v.count, 0, 1e7) || !int(v.round, 0, 1e7)) return null;
      if (!(v.event === null || v.event === 'king4' || v.event === 'ring') || !(v.breaker === null || str(v.breaker)) || !(v.drawer === null || str(v.drawer))) return null;
      return {
        kind: 'kings', ring: v.ring, pile, kings: v.kings as number, turn: v.turn as number, count: v.count as number,
        event: v.event as KingsPub['event'], breaker: v.breaker as string | null, drawer: v.drawer as string | null, round: v.round as number,
      };
    }
    default:
      return null;
  }
}

/** Validate an action sent by a guest. */
export function validAction(v: unknown): MiniAction | null {
  if (!isObj(v) || typeof v.a !== 'string') return null;
  switch (v.a) {
    case 'roll':
    case 'retry':
    case 'newRound':
    case 'pass':
    case 'newDeck':
      return { a: v.a };
    case 'pick':
      return { a: 'pick' };
    case 'flip':
      return int(v.r, 0, 4) && int(v.i, 0, 4) ? { a: 'flip', r: v.r as number, i: v.i as number } : null;
    case 'bet':
      return int(v.suit, 0, 3) ? { a: 'bet', suit: v.suit as number } : null;
    case 'guess':
      return v.dir === 'up' || v.dir === 'down' ? { a: 'guess', dir: v.dir } : null;
    case 'draw':
      return int(v.slot, 0, 51) ? { a: 'draw', slot: v.slot as number } : null;
    case 'broke':
      return { a: 'broke' };
    default:
      return null; // start / tick / newRace are host-only
  }
}
