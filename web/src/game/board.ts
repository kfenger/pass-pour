/**
 * Vorsløypa — a drinking board game for the whole group (one board, one die).
 * Pure game logic: the host applies moves, everyone sees the public state.
 */
import type { Player } from './types';
import { randInt, type Rng } from './random';

export const BOARD_SIZE = 36; // squares 0 (start) … 35 (goal)
export const BOARD_GOAL = BOARD_SIZE - 1;
export const BOARD_COLS = 6;

export type SquareKind =
  | 'start'
  | 'goal'
  | 'drink' // you drink 2
  | 'give' // hand out 2 sips (pick someone)
  | 'all' // cheers: everyone drinks 1
  | 'neighbors' // the players next to you drink 1
  | 'ladder' // shortcut forward
  | 'slide' // slide back + drink 1
  | 'again' // roll again
  | 'skip' // skip your next turn
  | 'water' // water break, safe
  | 'buddy' // pick a buddy: you both drink 1
  | 'swap' // swap places with someone (pick)
  | 'rule' // make a rule
  | 'challenge'; // do the challenge or drink 3

export interface Square {
  k: SquareKind;
  /** ladder / slide: where you end up */
  to?: number;
}

const S = (k: SquareKind, to?: number): Square => (to === undefined ? { k } : { k, to });

/** The board, square by square (snaking up from the bottom left). */
export const BOARD: Square[] = [
  S('start'), S('drink'), S('neighbors'), S('ladder', 11), S('give'), S('all'),
  S('water'), S('challenge'), S('drink'), S('slide', 4), S('again'), S('buddy'),
  S('rule'), S('drink'), S('swap'), S('give'), S('ladder', 23), S('challenge'),
  S('skip'), S('all'), S('drink'), S('slide', 13), S('neighbors'), S('water'),
  S('give'), S('challenge'), S('again'), S('drink'), S('ladder', 32), S('swap'),
  S('all'), S('slide', 22), S('buddy'), S('drink'), S('slide', 27), S('goal'),
];

export const BOARD_SIPS = { drink: 2, give: 2, all: 1, neighbors: 1, slide: 1, buddy: 1, challenge: 3, bump: 1, finish: 2 } as const;
export const BOARD_CHALLENGES = 16;

export interface BoardEvent {
  k: SquareKind | 'bump';
  /** square the event happened on */
  sq: number;
  /** player who landed there */
  id: string;
  /** chosen player (give / buddy / swap) */
  target?: string;
  /** challenge number */
  ch?: number;
  /** players already standing there (bump) */
  ids?: string[];
  /** challenge: done or drank */
  done?: boolean;
}

export interface BoardPub {
  kind: 'board';
  pos: Record<string, number>;
  /** index into players: whose turn it is */
  turn: number;
  die: number;
  /** counts rolls; the UI animates when it changes */
  rolls: number;
  /** the player who moved last, and the squares the pawn hopped over (for the animation) */
  mover: string | null;
  hops: number[];
  /** ladder / slide target after the hops */
  jump: number | null;
  events: BoardEvent[];
  /** roll = waiting for a roll; pick = the mover picks someone; challenge = do it or drink; done = someone won */
  phase: 'roll' | 'pick' | 'challenge' | 'done';
  /** players who skip their next turn */
  skip: string[];
  winner: string | null;
  /** every applied move bumps this */
  seq: number;
}

export type BoardMove =
  | { a: 'boardRoll' }
  | { a: 'boardPick'; id: string }
  | { a: 'boardChallenge'; done: boolean }
  | { a: 'boardNew' };

export interface BoardDrink {
  id: string;
  n: number;
}

export function boardFresh(players: Player[], rng: Rng): BoardPub {
  const pos: Record<string, number> = {};
  for (const p of players) pos[p.id] = 0;
  return {
    kind: 'board',
    pos,
    turn: players.length ? randInt(rng, players.length) : 0,
    die: 1,
    rolls: 0,
    mover: null,
    hops: [],
    jump: null,
    events: [],
    phase: 'roll',
    skip: [],
    winner: null,
    seq: 0,
  };
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** grid cell of a square (row 0 = bottom); rows snake left→right, right→left */
export function squareCell(i: number): { col: number; row: number } {
  const row = Math.floor(i / BOARD_COLS);
  const c = i % BOARD_COLS;
  return { row, col: row % 2 === 0 ? c : BOARD_COLS - 1 - c };
}

/** The player whose turn it is. */
export function boardTurn(pub: BoardPub, players: Player[]): Player | null {
  if (!players.length || pub.phase === 'done') return null;
  return players[wrap(pub.turn, players.length)];
}

/** Next turn, skipping (once) anyone who has to sit a turn out. */
function nextTurn(pub: BoardPub, players: Player[]): { turn: number; skip: string[] } {
  let skip = pub.skip.filter((id) => players.some((p) => p.id === id));
  let turn = pub.turn;
  for (let i = 0; i < players.length; i++) {
    turn = wrap(turn + 1, players.length);
    const id = players[turn].id;
    if (!skip.includes(id)) break;
    skip = skip.filter((x) => x !== id);
  }
  return { turn, skip };
}

/**
 * Apply a move. `host` may start a new game; `override` acts for the player
 * whose turn it is. Returns null when the move is not allowed.
 */
export function applyBoard(
  pub: BoardPub,
  act: BoardMove,
  by: string,
  players: Player[],
  o: { host: boolean; override: boolean; rng: Rng },
): { pub: BoardPub; drinks: BoardDrink[] } | null {
  const n = players.length;
  if (!n) return null;
  const drinks: BoardDrink[] = [];
  const me = boardTurn(pub, players);
  const mine = o.override || (!!me && me.id === by);
  const posOf = (id: string) => pub.pos[id] ?? 0;

  if (act.a === 'boardNew') {
    if (!o.host) return null; // only the host (or the one shared phone) starts a new game
    return { pub: { ...boardFresh(players, o.rng), seq: pub.seq + 1 }, drinks };
  }

  if (act.a === 'boardRoll') {
    if (pub.phase !== 'roll' || !me || !mine) return null;
    const die = 1 + randInt(o.rng, 6);
    const from = posOf(me.id);
    // hop square by square; overshooting the goal bounces back
    const hops: number[] = [];
    let at = from;
    let dir = 1;
    for (let i = 0; i < die; i++) {
      if (at === BOARD_GOAL) dir = -1;
      at += dir;
      hops.push(at);
    }
    const sq = BOARD[at];
    const jump = (sq.k === 'ladder' || sq.k === 'slide') && sq.to !== undefined ? sq.to : null;
    const end = jump ?? at;
    const pos = { ...pub.pos, [me.id]: end };
    const events: BoardEvent[] = [];
    let phase: BoardPub['phase'] = 'roll';
    let winner: string | null = null;
    let sameTurn = false;
    let skip = pub.skip.slice();

    // whoever already stands where you end up drinks 1 (not on start or goal)
    const there = players.filter((p) => p.id !== me.id && (pub.pos[p.id] ?? 0) === end && end !== 0 && end !== BOARD_GOAL).map((p) => p.id);

    switch (sq.k) {
      case 'goal':
        winner = me.id;
        phase = 'done';
        for (const p of players) if (p.id !== me.id) drinks.push({ id: p.id, n: BOARD_SIPS.finish });
        events.push({ k: 'goal', sq: at, id: me.id });
        break;
      case 'drink':
        drinks.push({ id: me.id, n: BOARD_SIPS.drink });
        events.push({ k: 'drink', sq: at, id: me.id });
        break;
      case 'all':
        for (const p of players) drinks.push({ id: p.id, n: BOARD_SIPS.all });
        events.push({ k: 'all', sq: at, id: me.id });
        break;
      case 'neighbors': {
        const i = players.indexOf(me);
        const nb = new Set([players[wrap(i - 1, n)].id, players[wrap(i + 1, n)].id]);
        nb.delete(me.id);
        for (const id of nb) drinks.push({ id, n: BOARD_SIPS.neighbors });
        events.push({ k: 'neighbors', sq: at, id: me.id, ids: [...nb] });
        break;
      }
      case 'slide':
        drinks.push({ id: me.id, n: BOARD_SIPS.slide });
        events.push({ k: 'slide', sq: at, id: me.id });
        break;
      case 'ladder':
        events.push({ k: 'ladder', sq: at, id: me.id });
        break;
      case 'again':
        sameTurn = true;
        events.push({ k: 'again', sq: at, id: me.id });
        break;
      case 'skip':
        if (!skip.includes(me.id)) skip.push(me.id);
        events.push({ k: 'skip', sq: at, id: me.id });
        break;
      case 'water':
      case 'rule':
        events.push({ k: sq.k, sq: at, id: me.id });
        break;
      case 'give':
      case 'buddy':
      case 'swap':
        events.push({ k: sq.k, sq: at, id: me.id });
        // alone at the table: nobody to pick
        if (n > 1) phase = 'pick';
        break;
      case 'challenge':
        events.push({ k: 'challenge', sq: at, id: me.id, ch: randInt(o.rng, BOARD_CHALLENGES) });
        phase = 'challenge';
        break;
      case 'start':
        break;
    }
    if (there.length) {
      for (const id of there) drinks.push({ id, n: BOARD_SIPS.bump });
      events.push({ k: 'bump', sq: end, id: me.id, ids: there });
    }
    let turn = pub.turn;
    if (phase === 'roll' && !sameTurn) ({ turn, skip } = nextTurn({ ...pub, skip }, players));
    return {
      pub: { ...pub, pos, die, rolls: pub.rolls + 1, mover: me.id, hops, jump, events, phase, skip, winner, turn, seq: pub.seq + 1 },
      drinks,
    };
  }

  if (act.a === 'boardPick') {
    if (pub.phase !== 'pick' || !me || !mine) return null;
    const ev = pub.events.find((e) => e.k === 'give' || e.k === 'buddy' || e.k === 'swap');
    const target = players.find((p) => p.id === act.id);
    if (!ev || !target || target.id === me.id) return null;
    let pos = pub.pos;
    if (ev.k === 'give') drinks.push({ id: target.id, n: BOARD_SIPS.give });
    if (ev.k === 'buddy') drinks.push({ id: me.id, n: BOARD_SIPS.buddy }, { id: target.id, n: BOARD_SIPS.buddy });
    if (ev.k === 'swap') pos = { ...pos, [me.id]: posOf(target.id), [target.id]: posOf(me.id) };
    const events = pub.events.map((e) => (e === ev ? { ...e, target: target.id } : e));
    const { turn, skip } = nextTurn(pub, players);
    return { pub: { ...pub, pos, events, phase: 'roll', turn, skip, seq: pub.seq + 1 }, drinks };
  }

  if (act.a === 'boardChallenge') {
    if (pub.phase !== 'challenge' || !me || !mine) return null;
    if (!act.done) drinks.push({ id: me.id, n: BOARD_SIPS.challenge });
    const events = pub.events.map((e) => (e.k === 'challenge' ? { ...e, done: act.done } : e));
    const { turn, skip } = nextTurn(pub, players);
    return { pub: { ...pub, events, phase: 'roll', turn, skip, seq: pub.seq + 1 }, drinks };
  }
  return null;
}

/* ---------------- validation of what the host broadcasts ---------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const id = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 64;
const KINDS = new Set<string>(['start', 'goal', 'drink', 'give', 'all', 'neighbors', 'ladder', 'slide', 'again', 'skip', 'water', 'buddy', 'swap', 'rule', 'challenge', 'bump']);

export function validBoardPub(v: Record<string, unknown>): BoardPub | null {
  if (!isObj(v.pos) || Object.keys(v.pos).length > 64) return null;
  const pos: Record<string, number> = {};
  for (const [k, p] of Object.entries(v.pos)) {
    if (!id(k) || !int(p, 0, BOARD_GOAL)) return null;
    pos[k] = p as number;
  }
  if (!int(v.turn, 0, 64) || !int(v.die, 1, 6) || !int(v.rolls, 0, 1e7) || !int(v.seq, 0, 1e9)) return null;
  if (!(v.mover === null || id(v.mover)) || !(v.winner === null || id(v.winner))) return null;
  if (!Array.isArray(v.hops) || v.hops.length > 6 || !v.hops.every((h) => int(h, 0, BOARD_GOAL))) return null;
  if (!(v.jump === null || int(v.jump, 0, BOARD_GOAL))) return null;
  if (!['roll', 'pick', 'challenge', 'done'].includes(v.phase as string)) return null;
  if (!Array.isArray(v.skip) || v.skip.length > 64 || !v.skip.every(id)) return null;
  if (!Array.isArray(v.events) || v.events.length > 4) return null;
  const events: BoardEvent[] = [];
  for (const e of v.events) {
    if (!isObj(e) || !KINDS.has(e.k as string) || !int(e.sq, 0, BOARD_GOAL) || !id(e.id)) return null;
    if (e.target !== undefined && !id(e.target)) return null;
    if (e.ch !== undefined && !int(e.ch, 0, BOARD_CHALLENGES - 1)) return null;
    if (e.ids !== undefined && !(Array.isArray(e.ids) && e.ids.length <= 64 && e.ids.every(id))) return null;
    events.push({
      k: e.k as BoardEvent['k'],
      sq: e.sq as number,
      id: e.id as string,
      ...(e.target !== undefined ? { target: e.target as string } : {}),
      ...(e.ch !== undefined ? { ch: e.ch as number } : {}),
      ...(e.ids !== undefined ? { ids: (e.ids as string[]).slice() } : {}),
      ...(typeof e.done === 'boolean' ? { done: e.done } : {}),
    });
  }
  return {
    kind: 'board',
    pos,
    turn: v.turn as number,
    die: v.die as number,
    rolls: v.rolls as number,
    mover: v.mover as string | null,
    hops: (v.hops as number[]).slice(),
    jump: v.jump as number | null,
    events,
    phase: v.phase as BoardPub['phase'],
    skip: (v.skip as string[]).slice(),
    winner: v.winner as string | null,
    seq: v.seq as number,
  };
}

export function validBoardMove(v: Record<string, unknown>): BoardMove | null {
  switch (v.a) {
    case 'boardRoll':
      return { a: 'boardRoll' };
    case 'boardNew':
      return { a: 'boardNew' };
    case 'boardPick':
      return id(v.id) ? { a: 'boardPick', id: v.id as string } : null;
    case 'boardChallenge':
      return typeof v.done === 'boolean' ? { a: 'boardChallenge', done: v.done } : null;
    default:
      return null;
  }
}

/** How long the board animates a roll (die, hops, shortcut / slide); drink alerts wait for it. */
export const BOARD_DIE_MS = 750;
export const BOARD_HOP_MS = 300;
export const BOARD_JUMP_MS = 800;
export const boardAnimMs = (pub: BoardPub) =>
  BOARD_DIE_MS + pub.hops.length * BOARD_HOP_MS + (pub.jump !== null ? BOARD_JUMP_MS + 250 : 0) + 200;
