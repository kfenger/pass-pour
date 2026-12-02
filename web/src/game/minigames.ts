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
import type { ModeId, OpusMusic, Player } from './types';
import { fullDeck, rankValue, udValue, type PlayingCard } from './engine';
import { cryptoRng, randInt, type Rng } from './random';
import type { CasinoGame } from './casino';
import { applyBoard, boardFresh, boardTurn, validBoardMove, validBoardPub, type BoardMove, type BoardPub } from './board';
import {
  CHIP_START, REBUY, applyCasino, bankFor, casinoTurn, initCasinoMini, validCasinoMove, validCasinoPub,
  type CasinoKind, type CasinoMove, type CasinoPub,
} from './casinoGames';

export type MiniKind = 'dice' | 'bus' | 'horse' | 'hl' | 'kings' | 'opus' | 'board' | CasinoKind;

export const MINI_OF: Partial<Record<ModeId, MiniKind>> = {
  dice: 'dice',
  bus: 'bus',
  horse: 'horse',
  'higher-lower': 'hl',
  kings: 'kings',
  opus: 'opus',
  board: 'board',
  'c-roulette': 'roulette',
  'c-blackjack': 'blackjack',
  'c-poker': 'poker',
  'c-updown': 'ccard',
  'c-redblack': 'ccard',
  'c-oddeven': 'ccard',
  'c-highcard': 'ccard',
};

export const CASINO_KINDS = new Set<MiniKind>(['roulette', 'blackjack', 'poker', 'ccard', 'horse']);
const CASINO_GAME: Partial<Record<ModeId, CasinoGame>> = { 'c-updown': 'updown', 'c-redblack': 'redblack', 'c-oddeven': 'oddeven', 'c-highcard': 'highcard' };
export const casinoGameOf = (mode: ModeId) => CASINO_GAME[mode];

export const BUS_ROWS = 5;
export const HORSE_FINISH = 7;
export const RING_SIZE = 52;
export const SUIT_LIST = ['♠', '♥', '♦', '♣'] as const;

export type DrinkWhy = 'mate' | 'caught' | 'you' | 'lost' | 'opus' | 'collision' | 'dropped' | 'seven' | 'eleven' | 'three' | 'nine' | 'bus' | 'horse' | 'nobody' | 'wrong' | 'same' | 'me' | 'king4' | 'ring' | 'refuse' | 'vote' | 'wyr' | 'board';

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
  /** everyone's cards from the draw that just finished, shown for a moment before the next step */
  revealed?: { picks: Record<string, PlayingCard>; low: string[]; tie: boolean; n: number } | null;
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
  /** player id → chips staked (casino) */
  stakes: Record<string, number>;
  chips: Record<string, number>;
  pos: number[];
  phase: 'bets' | 'race' | 'done';
  last: PlayingCard | null;
  winner: number | null;
  /** chips lost per losing player */
  losers: { id: string; n: number }[];
  backers: string[];
  /** chips paid out per winning player */
  payouts: Record<string, number>;
  races: number;
}

/** A winning horse pays 4× the stake (3 to 1). */
export const HORSE_PAYS = 4;
/** Up or Down: one prediction per turn; a miss costs one sip per card in the pile. */
export interface HlPub {
  kind: 'hl';
  /** the pile on the table (bottom first); the top card is the one to beat */
  pile: PlayingCard[];
  /** the pile that was just cleared after a miss (shown so everyone can count) */
  lastPile: PlayingCard[];
  turn: number;
  result: 'correct' | 'wrong' | 'same' | null;
  /** player who just predicted */
  last: string | null;
  pen: number;
  flips: number;
  /** option: a card of the same value costs double */
  sameDouble: boolean;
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
  /** 5: Thumb Master until the next 5 */
  thumb: string | null;
  /** Q: Question Master until the next Queen */
  qm: string | null;
  /** 8: drinking mates [drawer, mate] — until the next 8 */
  mates: string[][];
  /** J: rules made this game */
  rules: string[];
  /** what the drawer must do before the next card: pick who drinks (2), pick a mate (8), write a rule (J), or who lost (4/7/9/10) */
  need: 'give' | 'mate' | 'rule' | 'loser' | null;
  /** sips for breaking the ring (agreed before the game) */
  ringPen: number;
  /** 4: 'floor' = last hand on the floor drinks, 'girls' = all girls drink */
  four: 'floor' | 'girls';
  /** the 4th King was drawn: the game is over */
  over: boolean;
  round: number;
}
export interface OpusDie {
  /** index of the player holding it */
  holder: number;
  value: number;
  rolls: number;
  /** no roll yet since this player got the die (a 6 now = choose who gets it) */
  fresh: boolean;
  /** rolled a 6 on the first roll: the holder chooses who gets it */
  choosing: boolean;
  /** time of the last roll / hand-over (ms) — a die can't be rolled again while it is still tumbling */
  at?: number;
  /** counts real throws only (not hand-overs), so phones animate a throw exactly once */
  rollNo?: number;
}

/** how long one throw takes: no spamming the roll button */
export const OPUS_ROLL_MS = 2600;
export interface OpusEvent {
  k: 'pass' | 'choose' | 'gave' | 'collision' | 'dropped' | 'drop';
  id?: string;
  to?: string;
}
export interface OpusPub {
  kind: 'opus';
  phase: 'ready' | 'playing' | 'drop';
  dice: OpusDie[];
  /** host clock (ms) when the song was started */
  startedAt: number | null;
  /** seconds from the start of the song to the drop */
  dropAt: number;
  penalty: number;
  losers: string[];
  events: OpusEvent[];
  seq: number;
  /** the app plays its built-in track (otherwise the group plays the real song) */
  music: OpusMusic;
}
export type MiniPub = DicePub | BusPub | HorsePub | HlPub | KingsPub | OpusPub | BoardPub | CasinoPub;

export interface MiniPriv {
  deck: PlayingCard[];
  hidden?: PlayingCard[][];
  /** Ring of Fire: the face-down card in each ring slot */
  slots?: PlayingCard[];
  /** Blackjack: the dealer's hidden card; Poker: everyone's hole cards */
  hole?: PlayingCard | null;
  holes?: Record<string, PlayingCard[]>;
}
export interface MiniState {
  pub: MiniPub;
  priv: MiniPriv;
}

/** Options chosen before a game starts. */
export interface MiniOptions {
  /** Up or Down: same value costs double */
  sameDouble?: boolean;
  /** Opus: sips for holding a die at the drop */
  opusPenalty?: number;
  /** Opus: seconds from start of the song to the drop */
  opusDrop?: number;
  /** Opus: number of dice */
  opusDice?: number;
  /** Opus: the app plays its own track */
  opusMusic?: OpusMusic;
  /** Ring of Fire: sips for breaking the ring (1–3) */
  ringPen?: number;
  /** Ring of Fire: 4 = floor or girls */
  kingsFour?: 'floor' | 'girls';
  /** Casino: everyone's chips carried over from the last casino game */
  chips?: Record<string, number>;
  /** Casino: which turn game (Higher or Lower, Red or Black, …) */
  casinoGame?: CasinoGame;
}

/** Game options from the player's settings. */
/** Eric Prydz – Opus (album version): the drop hits at 3:43.8 */
export const OPUS_DROP = 224;

export function miniOptions(s: { sameDouble?: boolean; opusPenalty?: number; opusDrop?: number; opusDice?: number; opusMusic?: OpusMusic; ringPen?: number; kingsFour?: 'floor' | 'girls' }): MiniOptions {
  // Opus: always one die and the real song's drop
  return { sameDouble: s.sameDouble, opusPenalty: s.opusPenalty, opusDrop: OPUS_DROP, opusDice: 1, opusMusic: 'file', ringPen: s.ringPen, kingsFour: s.kingsFour };
}

export { udValue } from './engine';

export type MiniAction =
  | { a: 'roll' }
  | { a: 'pick'; id?: string }
  | { a: 'flip'; r: number; i: number }
  | { a: 'retry' }
  | { a: 'newRound' }
  | { a: 'bet'; suit: number; id?: string; amount?: number }
  | { a: 'start' }
  | { a: 'tick' }
  | { a: 'newRace' }
  | { a: 'guess'; dir: 'up' | 'down' }
  | { a: 'pass' }
  | { a: 'draw'; slot: number }
  | { a: 'broke'; id?: string }
  | { a: 'newDeck' }
  | { a: 'give'; id: string }
  | { a: 'mate'; id: string }
  | { a: 'rule'; text: string }
  | { a: 'loser'; id: string }
  | { a: 'caught'; id: string }
  | { a: 'skip' }
  | { a: 'opusRoll'; die: number }
  | { a: 'opusGive'; die: number; id: string }
  | { a: 'opusDropped'; die: number }
  | { a: 'opusStart'; offset?: number }
  | { a: 'opusTick' }
  | { a: 'opusDrop' }
  | { a: 'opusReset' }
  | BoardMove
  | CasinoMove;

/** Override actor: one shared phone, or the room host acting for an absent player. */
export const HOST = 'host';

export interface ApplyOpts {
  /** the actor is the room host (may run host-only steps like starting the race) */
  host?: boolean;
  rng?: Rng;
  /** clock for Opus (defaults to Date.now) */
  now?: number;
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

export function initMini(kind: MiniKind, players: Player[], rng: Rng = cryptoRng, opts: MiniOptions = {}): MiniState {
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
        pub: {
          kind, bets: Object.fromEntries(players.map((p, i) => [p.id, i % 4])), stakes: {}, chips: bankFor(players, opts.chips),
          pos: [0, 0, 0, 0], phase: 'bets', last: null, winner: null, losers: [], backers: [], payouts: {}, races: 0,
        },
      };
    case 'hl':
      return { priv, pub: { kind, pile: [deal(priv, rng)], lastPile: [], turn: start(players, rng), result: null, last: null, pen: 0, flips: 0, sameDouble: !!opts.sameDouble } };
    case 'opus':
      return { priv, pub: opusFresh(players, rng, opts) };
    case 'board':
      return { priv, pub: boardFresh(players, rng) };
    case 'roulette':
    case 'blackjack':
    case 'poker':
    case 'ccard':
      return initCasinoMini(kind, players, rng, { chips: opts.chips, game: opts.casinoGame });
    case 'kings':
      priv.slots = fullDeck(rng);
      return { priv, pub: { kind, ring: '1'.repeat(RING_SIZE), pile: [], kings: 0, turn: start(players, rng), count: 0, event: null, breaker: null, drawer: null, round: 1, ...kingsFresh(opts) } };
  }
}

function opusDice(players: Player[], rng: Rng, count: number): OpusDie[] {
  const n = Math.max(1, players.length);
  const first = randInt(rng, n);
  // with two dice, the second starts on the opposite side of the circle
  return Array.from({ length: Math.min(2, Math.max(1, count)) }, (_, i) => ({ holder: (first + Math.floor((i * n) / 2)) % n, value: 1, rolls: 0, fresh: true, choosing: false }));
}

function opusFresh(players: Player[], rng: Rng, opts: MiniOptions): OpusPub {
  const dice = opts.opusDice ?? (players.length > 6 ? 2 : 1);
  return {
    kind: 'opus', phase: 'ready', dice: opusDice(players, rng, dice), startedAt: null,
    dropAt: Math.min(900, Math.max(20, Math.round(opts.opusDrop ?? 240))), penalty: Math.min(10, Math.max(1, Math.round(opts.opusPenalty ?? 5))),
    losers: [], events: [], seq: 0, music: opts.opusMusic ?? 'yt',
  };
}

/** The player who must act now (null when nobody in particular). */
export function turnPlayer(pub: MiniPub, players: Player[]): Player | null {
  if (!players.length) return null;
  switch (pub.kind) {
    case 'roulette':
    case 'blackjack':
    case 'poker':
    case 'ccard':
      return casinoTurn(pub, players);
    case 'dice':
      return at(players, pub.pass ? pub.roller + 1 : pub.roller);
    case 'bus':
      return pub.phase === 'ride' ? at(players, pub.rider) : null;
    case 'hl':
      return at(players, pub.turn);
    case 'kings':
      return at(players, pub.turn);
    case 'board':
      return boardTurn(pub, players);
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
    case 'roulette':
    case 'blackjack':
    case 'poker':
    case 'ccard': {
      const res = applyCasino({ pub, priv: st.priv }, act as CasinoMove, by, players, { host, override, rng });
      return res ? { st: { pub: res.pub, priv: res.priv }, drinks } : null;
    }
    /* ---------------- Board game ---------------- */
    case 'board': {
      const res = applyBoard(pub, act as BoardMove, by, players, { host, override, rng });
      return res ? { st: { pub: res.pub, priv }, drinks: res.drinks.map((d) => ({ ...d, why: 'board' as const })) } : null;
    }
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
            const revealed = { picks, low: lowest, tie: true, n: (pub.revealed?.n ?? 0) + 1 };
            return { st: { priv, pub: { ...pub, picks: kept, contenders: lowest, pickRound: pub.pickRound + 1, revealed } }, drinks };
          }
          const rider = Math.max(0, players.findIndex((p) => p.id === lowest[0]));
          const revealed = { picks, low: lowest, tie: false, n: (pub.revealed?.n ?? 0) + 1 };
          return { st: { priv, pub: { ...pub, picks, revealed, phase: 'ride', rider, up: pyramid(priv, rng), row: 0, status: 'play', bust: null, deals: pub.deals + 1 } }, drinks };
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
      const chips = { ...pub.chips };
      for (const p of players) chips[p.id] ??= CHIP_START;
      if (act.a === 'bet') {
        if (pub.phase !== 'bets' || !Number.isInteger(act.suit) || act.suit < 0 || act.suit > 3) return null;
        const id = override ? act.id : by;
        if (!id || !players.some((p) => p.id === id)) return null;
        const stakes = { ...pub.stakes };
        if (act.amount !== undefined) {
          const amt = Math.floor(act.amount);
          if (!(amt >= 0) || amt > chips[id]) return null;
          if (amt > 0) stakes[id] = amt;
          else delete stakes[id];
        }
        return { st: { priv, pub: { ...pub, chips, stakes, bets: { ...pub.bets, [id]: act.suit } } }, drinks };
      }
      if (act.a === 'rebuy') {
        const id = override ? act.id : by;
        if (!id || pub.phase === 'race' || (chips[id] ?? 0) >= 10) return null;
        chips[id] = (chips[id] ?? 0) + REBUY;
        return { st: { priv, pub: { ...pub, chips } }, drinks };
      }
      if (!host) return null; // only the host runs the race
      if (act.a === 'start') {
        if (pub.phase === 'race') return null;
        const bets = { ...pub.bets };
        players.forEach((p, i) => (bets[p.id] ??= i % 4));
        // stakes leave the players' chips when the race starts
        const stakes: Record<string, number> = {};
        for (const [id, amt] of Object.entries(pub.stakes)) {
          const pay = Math.min(amt, chips[id] ?? 0);
          if (pay > 0) {
            stakes[id] = pay;
            chips[id] -= pay;
          }
        }
        priv.deck = fullDeck(rng);
        return { st: { priv, pub: { ...pub, bets, stakes, chips, pos: [0, 0, 0, 0], phase: 'race', last: null, winner: null, losers: [], backers: [], payouts: {}, races: pub.races + 1 } }, drinks };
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
        const payouts: Record<string, number> = {};
        for (const [id, stake] of Object.entries(pub.stakes)) {
          if ((pub.bets[id] ?? 0) === s) {
            backers.push(id);
            payouts[id] = stake * HORSE_PAYS;
            chips[id] = (chips[id] ?? 0) + payouts[id];
          } else losers.push({ id, n: stake });
        }
        return { st: { priv, pub: { ...pub, chips, pos, last: card, phase: 'done', winner: s, losers, backers, payouts } }, drinks };
      }
      if (act.a === 'newRace') {
        if (pub.phase !== 'done') return null;
        return { st: { priv, pub: { ...pub, phase: 'bets', stakes: {}, pos: [0, 0, 0, 0], last: null, winner: null, losers: [], backers: [], payouts: {} } }, drinks };
      }
      return null;
    }

    /* ---------------- Up or Down ---------------- */
    case 'hl': {
      const me = n ? at(players, pub.turn) : null;
      if (!mine(me) || act.a !== 'guess' || (act.dir !== 'up' && act.dir !== 'down')) return null;
      const next = deal(priv, rng);
      const top = pub.pile[pub.pile.length - 1];
      const diff = udValue(next) - udValue(top);
      const pile = [...pub.pile, next];
      const turn = n ? (pub.turn + 1) % n : 0; // play always moves on to the next player
      const common = { last: me?.id ?? null, flips: pub.flips + 1, turn };
      if (diff !== 0 && diff > 0 === (act.dir === 'up')) {
        return { st: { priv, pub: { ...pub, ...common, pile, result: 'correct', pen: 0 } }, drinks };
      }
      // a miss (or the same value): drink one sip per card in the pile, then the pile is cleared
      const pen = pile.length * (diff === 0 && pub.sameDouble ? 2 : 1);
      if (me) drinks.push({ id: me.id, n: pen, why: diff === 0 ? 'same' : 'wrong' });
      return { st: { priv, pub: { ...pub, ...common, pile: [deal(priv, rng)], lastPile: pile, result: diff === 0 ? 'same' : 'wrong', pen } }, drinks };
    }

    /* ---------------- Opus ---------------- */
    case 'opus': {
      const now = opts.now ?? Date.now();
      const ev = (e: OpusEvent) => [...pub.events, e].slice(-4);
      if (act.a === 'opusStart') {
        if (!host || pub.phase !== 'ready') return null;
        // the song may already be a few seconds in (YouTube started before the tap reached us)
        const offset = Math.min(900, Math.max(0, Number(act.offset) || 0));
        return { st: { priv, pub: { ...pub, phase: 'playing', startedAt: now - offset * 1000, losers: [], events: [], seq: pub.seq + 1 } }, drinks };
      }
      if (act.a === 'opusReset') {
        if (!host || pub.phase === 'playing') return null;
        return { st: { priv, pub: { ...pub, phase: 'ready', dice: opusDice(players, rng, pub.dice.length), startedAt: null, losers: [], events: [], seq: pub.seq + 1 } }, drinks };
      }
      if (act.a === 'opusTick' || act.a === 'opusDrop') {
        if (!host || pub.phase !== 'playing' || pub.startedAt === null) return null;
        // the timer reached the drop — or the host tapped "Drop!" when it hit
        if (act.a === 'opusTick' && now - pub.startedAt < pub.dropAt * 1000) return null;
        // with the real song on YouTube the video's own clock decides (it may be paused)
        if (act.a === 'opusTick' && (pub.music === 'yt' || pub.music === 'file')) return null;
        // THE DROP: whoever holds a die loses
        const losers = [...new Set(pub.dice.map((d) => at(players, d.holder).id))];
        for (const id of losers) drinks.push({ id, n: pub.penalty, why: 'opus' });
        return { st: { priv, pub: { ...pub, phase: 'drop', losers, events: ev({ k: 'drop' }), seq: pub.seq + 1 } }, drinks };
      }
      if (pub.phase !== 'playing' || n === 0) return null;
      if (act.a !== 'opusRoll' && act.a !== 'opusGive' && act.a !== 'opusDropped') return null;
      const di = act.die;
      if (!Number.isInteger(di) || di < 0 || di >= pub.dice.length) return null;
      const die = pub.dice[di];
      const holder = at(players, die.holder);
      if (!mine(holder)) return null;
      const dice = pub.dice.map((d) => ({ ...d }));
      const events: OpusEvent[] = [];
      /** move a die to a player; landing on someone who already holds the other die = penalty */
      const moveTo = (idx: number) => {
        let target = ((idx % n) + n) % n;
        const other = dice.find((d, j) => j !== di && d.holder === target);
        if (other) {
          drinks.push({ id: at(players, target).id, n: 1, why: 'collision' });
          events.push({ k: 'collision', id: at(players, target).id });
          target = (target + 1) % n; // the die moves on so nobody holds both
        }
        dice[di] = { holder: target, value: dice[di].value, rolls: 0, fresh: true, choosing: false, at: now, rollNo: dice[di].rollNo ?? 0 };
      };
      if (act.a === 'opusDropped') {
        drinks.push({ id: holder.id, n: 1, why: 'dropped' });
        return { st: { priv, pub: { ...pub, events: ev({ k: 'dropped', id: holder.id }), seq: pub.seq + 1 } }, drinks };
      }
      if (act.a === 'opusGive') {
        if (!die.choosing) return null;
        const idx = players.findIndex((p) => p.id === act.id);
        if (idx < 0 || idx === die.holder) return null;
        moveTo(idx);
        return { st: { priv, pub: { ...pub, dice, events: [...pub.events, { k: 'gave', id: holder.id, to: act.id } as OpusEvent, ...events].slice(-4), seq: pub.seq + 1 } }, drinks };
      }
      // roll
      if (die.choosing) return null;
      if (die.at !== undefined && now - die.at < OPUS_ROLL_MS) return null; // still tumbling
      const value = 1 + randInt(rng, 6);
      if (value !== 6) {
        dice[di] = { ...die, value, rolls: die.rolls + 1, fresh: false, at: now, rollNo: (die.rollNo ?? 0) + 1 };
        return { st: { priv, pub: { ...pub, dice, seq: pub.seq + 1 } }, drinks };
      }
      if (die.fresh) {
        // a 6 on the very first roll: you choose who gets the die
        dice[di] = { ...die, value, rolls: die.rolls + 1, fresh: false, choosing: true, at: now, rollNo: (die.rollNo ?? 0) + 1 };
        return { st: { priv, pub: { ...pub, dice, events: ev({ k: 'choose', id: holder.id }), seq: pub.seq + 1 } }, drinks };
      }
      dice[di] = { ...die, value, rollNo: (die.rollNo ?? 0) + 1 };
      moveTo(die.holder + 1);
      const to = at(players, dice[di].holder).id;
      return { st: { priv, pub: { ...pub, dice, events: [...pub.events, { k: 'pass', id: holder.id, to } as OpusEvent, ...events].slice(-4), seq: pub.seq + 1 } }, drinks };
    }

    /* ---------------- Ring of Fire ---------------- */
    case 'kings': {
      const left = ringLeft(pub);
      const drawerP = pub.drawer ? (players.find((p) => p.id === pub.drawer) ?? null) : null;
      const isPlayer = (id?: string): id is string => !!id && players.some((p) => p.id === id);
      /** sips for one player — their drinking mate drinks the same (no chain) */
      const sip = (id: string, k: number, why: DrinkWhy, chug = false) => {
        drinks.push({ id, n: k, why, ...(chug ? { chug: true } : {}) });
        for (const pair of pub.mates) {
          const other = pair[0] === id ? pair[1] : pair[1] === id ? pair[0] : null;
          if (other && isPlayer(other)) drinks.push({ id: other, n: k, why: 'mate', ...(chug ? { chug: true } : {}) });
        }
      };
      if (act.a === 'broke') {
        // Self-report on your own phone, or the host marks who broke the ring.
        const id = override ? act.id : by;
        if (!isPlayer(id) || pub.over) return null;
        sip(id, pub.ringPen, 'ring');
        return { st: { priv, pub: { ...pub, event: 'ring', breaker: id } }, drinks };
      }
      if (act.a === 'newDeck') {
        if (!pub.over && left > 0) return null;
        const drawer = n ? at(players, pub.turn) : null;
        if (!host && !mine(drawer)) return null;
        priv.slots = fullDeck(rng);
        return {
          st: { priv, pub: { ...pub, ring: '1'.repeat(RING_SIZE), pile: [], kings: 0, event: null, breaker: null, drawer: null, round: pub.round + 1, thumb: null, qm: null, mates: [], rules: [], need: null, over: false } },
          drinks,
        };
      }
      if (act.a === 'caught') {
        // the Thumb Master / Question Master caught someone
        const catcher = override ? null : by;
        if (!override && catcher !== pub.thumb && catcher !== pub.qm) return null;
        if (!isPlayer(act.id) || act.id === catcher || pub.over) return null;
        sip(act.id, 1, 'caught');
        return { st: { priv, pub: { ...pub, event: null } }, drinks };
      }
      // answers to the latest card (the drawer, or the host for an absent drawer)
      if (act.a === 'give' || act.a === 'mate' || act.a === 'rule' || act.a === 'loser' || act.a === 'skip') {
        if (!pub.need || !drawerP || !mine(drawerP)) return null;
        if (act.a === 'skip') return pub.need === 'give' || pub.need === 'mate' ? null : { st: { priv, pub: { ...pub, need: null } }, drinks };
        if (act.a === 'give') {
          if (pub.need !== 'give' || !isPlayer(act.id)) return null;
          sip(act.id, 1, 'you');
          return { st: { priv, pub: { ...pub, need: null } }, drinks };
        }
        if (act.a === 'mate') {
          if (pub.need !== 'mate' || !isPlayer(act.id) || act.id === drawerP.id) return null;
          return { st: { priv, pub: { ...pub, need: null, mates: [[drawerP.id, act.id]] } }, drinks };
        }
        if (act.a === 'rule') {
          const text = act.text.replace(/\s+/g, ' ').trim().slice(0, 80);
          if (pub.need !== 'rule' || !text) return null;
          return { st: { priv, pub: { ...pub, need: null, rules: [...pub.rules, text].slice(-6) } }, drinks };
        }
        if (pub.need !== 'loser' || !isPlayer(act.id)) return null;
        sip(act.id, 1, 'lost');
        return { st: { priv, pub: { ...pub, need: null } }, drinks };
      }
      if (act.a !== 'draw') return null;
      const drawer = n ? at(players, pub.turn) : null;
      if (!mine(drawer) || pub.over) return null;
      // a 2 or an 8 has to be finished first
      if (pub.need === 'give' || pub.need === 'mate') return null;
      const sl = act.slot;
      if (!Number.isInteger(sl) || sl < 0 || sl >= RING_SIZE || pub.ring[sl] !== '1') return null;
      const card = priv.slots![sl];
      const ring = pub.ring.slice(0, sl) + '0' + pub.ring.slice(sl + 1);
      const kings = pub.kings + (card.rank === 'K' ? 1 : 0);
      const fourth = kings === 4 && card.rank === 'K';
      let { thumb, qm, mates } = pub;
      let need: KingsPub['need'] = null;
      switch (card.rank) {
        case '2':
          need = players.length > 1 ? 'give' : null;
          break;
        case '3':
          if (drawer) sip(drawer.id, 1, 'me');
          break;
        case '4':
          need = pub.four === 'floor' ? 'loser' : null;
          break;
        case '5':
          thumb = drawer?.id ?? null;
          break;
        case '7':
        case '9':
        case '10':
          need = 'loser';
          break;
        case '8':
          mates = [];
          need = players.length > 1 ? 'mate' : null;
          break;
        case 'J':
          need = 'rule';
          break;
        case 'Q':
          qm = drawer?.id ?? null;
          break;
      }
      // the 4th King: drink the whole King's Cup — the game is over
      if (drawer && fourth) sip(drawer.id, 1, 'king4', true);
      const top: PileCard = { c: card, s: sl, r: Math.round(rng() * 50 - 25), x: Math.round(rng() * 24 - 12), y: Math.round(rng() * 16 - 8) };
      return {
        st: {
          priv,
          pub: {
            ...pub, ring, pile: [...pub.pile, top].slice(-8), kings, count: pub.count + 1,
            turn: n ? (pub.turn + 1) % n : 0, event: fourth ? 'king4' : null, breaker: null, drawer: drawer?.id ?? null,
            thumb, qm, mates, need: fourth ? null : need, over: fourth,
          },
        },
        drinks,
      };
    }
  }
}

function kingsFresh(opts: MiniOptions) {
  return {
    thumb: null, qm: null, mates: [] as string[][], rules: [] as string[], need: null,
    ringPen: Math.min(3, Math.max(1, Math.round(opts.ringPen ?? 2))), four: opts.kingsFour === 'girls' ? ('girls' as const) : ('floor' as const), over: false,
  };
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
    case 'roulette':
    case 'blackjack':
    case 'poker':
    case 'ccard':
      return validCasinoPub(v);
    case 'board':
      return validBoardPub(v);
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
      let revealed: BusPub['revealed'] = null;
      if (isObj(v.revealed) && isObj(v.revealed.picks) && Array.isArray(v.revealed.low) && int(v.revealed.n, 0, 1e7)) {
        const rp: Record<string, PlayingCard> = {};
        for (const [k, c] of Object.entries(v.revealed.picks).slice(0, 32)) {
          const pc = card(c);
          if (str(k) && pc) rp[k] = pc;
        }
        revealed = { picks: rp, low: (v.revealed.low as unknown[]).filter((x): x is string => str(x)).slice(0, 32), tie: v.revealed.tie === true, n: v.revealed.n as number };
      }
      return {
        revealed,
        kind: 'bus', phase: v.phase, picks, contenders: v.contenders as string[], pickRound: v.pickRound as number,
        up: up as (PlayingCard | null)[][], row: v.row as number, rider: v.rider as number, status: v.status as BusPub['status'], bust, deals: v.deals as number,
      };
    }
    case 'horse': {
      if (!isObj(v.bets) || Object.keys(v.bets).length > 32 || !Object.entries(v.bets).every(([k, s]) => str(k) && int(s, 0, 3))) return null;
      if (!Array.isArray(v.pos) || v.pos.length !== 4 || !v.pos.every((p) => int(p, 0, HORSE_FINISH))) return null;
      if (!['bets', 'race', 'done'].includes(v.phase as string) || !cardOrNull(v.last) || !(v.winner === null || int(v.winner, 0, 3))) return null;
      if (!Array.isArray(v.losers) || v.losers.length > 32 || !v.losers.every((l) => isObj(l) && str(l.id) && int(l.n, 0, 1e9))) return null;
      if (!Array.isArray(v.backers) || v.backers.length > 32 || !v.backers.every((b) => str(b)) || !int(v.races, 0, 1e7)) return null;
      const chipMap = (m: unknown) => isObj(m) && Object.keys(m).length <= 32 && Object.entries(m).every(([k, n]) => str(k) && int(n, 0, 1e10));
      if (!chipMap(v.stakes) || !chipMap(v.chips) || !chipMap(v.payouts)) return null;
      return {
        kind: 'horse', bets: v.bets as Record<string, number>, stakes: v.stakes as Record<string, number>, chips: v.chips as Record<string, number>,
        pos: v.pos as number[], phase: v.phase as HorsePub['phase'], last: v.last as PlayingCard | null, winner: v.winner as number | null,
        losers: v.losers as { id: string; n: number }[], backers: v.backers as string[], payouts: v.payouts as Record<string, number>, races: v.races as number,
      };
    }
    case 'hl': {
      const cards = (x: unknown) => Array.isArray(x) && x.length <= 60 && x.every((c) => !!card(c));
      if (!cards(v.pile) || (v.pile as unknown[]).length === 0 || !cards(v.lastPile)) return null;
      if (!int(v.turn, 0, 64) || !int(v.pen, 0, 200) || !int(v.flips, 0, 1e7) || !(v.last === null || str(v.last))) return null;
      if (!(v.result === null || ['correct', 'wrong', 'same'].includes(v.result as string))) return null;
      return {
        kind: 'hl', pile: (v.pile as unknown[]).map((x) => card(x)!), lastPile: (v.lastPile as unknown[]).map((x) => card(x)!), turn: v.turn as number,
        result: v.result as HlPub['result'], last: v.last as string | null, pen: v.pen as number, flips: v.flips as number, sameDouble: v.sameDouble === true,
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
      const optId = (x: unknown) => x === null || x === undefined || str(x);
      if (!optId(v.thumb) || !optId(v.qm) || !['give', 'mate', 'rule', 'loser', null, undefined].includes(v.need as string)) return null;
      if (!Array.isArray(v.mates) || v.mates.length > 1 || !v.mates.every((m) => Array.isArray(m) && m.length === 2 && m.every((x) => str(x)))) return null;
      if (!Array.isArray(v.rules) || v.rules.length > 6 || !v.rules.every((x) => typeof x === 'string' && x.length <= 80)) return null;
      if (!int(v.ringPen, 1, 3) || !(v.four === 'floor' || v.four === 'girls')) return null;
      return {
        kind: 'kings', ring: v.ring, pile, kings: v.kings as number, turn: v.turn as number, count: v.count as number,
        event: v.event as KingsPub['event'], breaker: v.breaker as string | null, drawer: v.drawer as string | null, round: v.round as number,
        thumb: (v.thumb as string) ?? null, qm: (v.qm as string) ?? null, mates: v.mates as string[][], rules: v.rules as string[],
        need: (v.need as KingsPub['need']) ?? null, ringPen: v.ringPen as number, four: v.four, over: v.over === true,
      };
    }
    case 'opus': {
      if (!['ready', 'playing', 'drop'].includes(v.phase as string) || !Array.isArray(v.dice) || v.dice.length < 1 || v.dice.length > 2) return null;
      const dice: OpusDie[] = [];
      for (const d of v.dice) {
        if (!isObj(d) || !int(d.holder, 0, 64) || !int(d.value, 1, 6) || !int(d.rolls, 0, 1e6)) return null;
        dice.push({ holder: d.holder as number, value: d.value as number, rolls: d.rolls as number, fresh: d.fresh === true, choosing: d.choosing === true, ...(typeof d.at === 'number' && Number.isFinite(d.at) ? { at: d.at } : {}), ...(int(d.rollNo, 0, 1e7) ? { rollNo: d.rollNo as number } : {}) });
      }
      if (!(v.startedAt === null || (typeof v.startedAt === 'number' && Number.isFinite(v.startedAt)))) return null;
      if (!int(v.dropAt, 20, 900) || !int(v.penalty, 1, 10) || !int(v.seq, 0, 1e7)) return null;
      if (v.music === undefined || v.music === false) v.music = 'own';
      if (v.music === true) v.music = 'app';
      if (!['yt', 'file', 'app', 'own'].includes(v.music as string)) return null;
      if (!Array.isArray(v.losers) || v.losers.length > 2 || !v.losers.every((x) => str(x))) return null;
      if (!Array.isArray(v.events) || v.events.length > 4) return null;
      const events: OpusEvent[] = [];
      for (const e of v.events) {
        if (!isObj(e) || !['pass', 'choose', 'gave', 'collision', 'dropped', 'drop'].includes(e.k as string)) return null;
        events.push({ k: e.k as OpusEvent['k'], ...(str(e.id) ? { id: e.id as string } : {}), ...(str(e.to) ? { to: e.to as string } : {}) });
      }
      return { kind: 'opus', phase: v.phase as OpusPub['phase'], dice, startedAt: v.startedAt as number | null, dropAt: v.dropAt as number, penalty: v.penalty as number, losers: v.losers as string[], events, seq: v.seq as number, music: v.music as OpusMusic };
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
      return int(v.suit, 0, 3) && (v.amount === undefined || int(v.amount, 0, 1e9)) ? { a: 'bet', suit: v.suit as number, ...(v.amount !== undefined ? { amount: v.amount as number } : {}) } : null;
    case 'guess':
      return v.dir === 'up' || v.dir === 'down' ? { a: 'guess', dir: v.dir } : null;
    case 'draw':
      return int(v.slot, 0, 51) ? { a: 'draw', slot: v.slot as number } : null;
    case 'broke':
      return { a: 'broke' };
    case 'give':
    case 'mate':
    case 'loser':
    case 'caught':
      return str(v.id) ? { a: v.a, id: v.id as string } : null;
    case 'rule':
      return typeof v.text === 'string' && v.text.trim().length > 0 && v.text.length <= 200 ? { a: 'rule', text: v.text } : null;
    case 'skip':
      return { a: 'skip' };
    case 'opusRoll':
    case 'opusDropped':
      return int(v.die, 0, 1) ? { a: v.a, die: v.die as number } : null;
    case 'opusGive':
      return int(v.die, 0, 1) && str(v.id) ? { a: 'opusGive', die: v.die as number, id: v.id as string } : null;
    case 'rebuy':
      return { a: 'rebuy' };
    case 'boardRoll':
    case 'boardPick':
    case 'boardChallenge':
    case 'boardNew':
      return validBoardMove(v);
    default:
      return validCasinoMove(v); // start / tick / newRace are host-only
  }
}
