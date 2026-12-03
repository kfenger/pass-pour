/**
 * Vorsløypa — a drinking board game for the whole group (one board, one die).
 * Pure game logic: the host applies moves, everyone sees the public state.
 */
import type { Player } from './types';
import { randInt, type Rng } from './random';

export const BOARD_SIZE = 36; // squares 0 (start) … 35 (goal)
export const BOARD_GOAL = BOARD_SIZE - 1;

export type SquareKind =
  | 'start'
  | 'goal'
  | 'drink' // you drink 2
  | 'give' // hand out 2 sips (say out loud who gets them)
  | 'all' // cheers: everyone drinks 1
  | 'neighbors' // the players next to you drink 1
  | 'ladder' // shortcut forward
  | 'slide' // slide back + drink 1
  | 'again' // roll again
  | 'skip' // skip your next turn
  | 'duo' // two players (taken in turns from the whole group) drink 2
  | 'buddy' // pick a drinking buddy: from now on you drink together
  | 'swap' // swap places with the leader (or, if you lead, with the last)
  | 'category' // name things in a category, round the table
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
  S('start'), S('drink'), S('duo'), S('ladder', 11), S('give'), S('all'),
  S('neighbors'), S('challenge'), S('category'), S('slide', 4), S('again'), S('buddy'),
  S('rule'), S('duo'), S('swap'), S('give'), S('ladder', 23), S('challenge'),
  S('skip'), S('all'), S('category'), S('slide', 13), S('duo'), S('neighbors'),
  S('give'), S('challenge'), S('again'), S('drink'), S('ladder', 32), S('swap'),
  S('duo'), S('slide', 22), S('buddy'), S('category'), S('slide', 27), S('goal'),
];

export const BOARD_SIPS = { drink: 2, give: 2, all: 1, neighbors: 1, slide: 1, buddy: 1, challenge: 3, bump: 1, finish: 2, duo: 2 } as const;
export const BOARD_CHALLENGES = 16;
export const BOARD_CATEGORIES = 24;

export interface BoardEvent {
  k: SquareKind | 'bump' | 'along';
  /** square the event happened on */
  sq: number;
  /** player who landed there */
  id: string;
  /** chosen player (give / buddy / swap) */
  target?: string;
  /** challenge / category number */
  ch?: number;
  /** players already standing there (bump) */
  ids?: string[];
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
  /** roll = waiting for a roll; pick = the mover picks someone; done = someone won */
  phase: 'roll' | 'pick' | 'done';
  /** players who skip their next turn */
  skip: string[];
  winner: string | null;
  /** drinking buddies, both ways: when one drinks, the other drinks along */
  buddies: Record<string, string>;
  /** players not yet picked for a "duo" square this round (everyone gets a go before anyone twice) */
  bag: string[];
  /** every applied move bumps this */
  seq: number;
}

export type BoardMove =
  | { a: 'boardRoll' }
  | { a: 'boardPick'; id: string }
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
    bag: [],
    buddies: {},
    seq: 0,
  };
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** Buddies drink along: adds their sips to `drinks` and returns who was added. */
function withBuddies(drinks: BoardDrink[], buddies: Record<string, string>, skip: string | null = null): string[] {
  const added: string[] = [];
  for (const d of drinks.slice()) {
    const b = buddies[d.id];
    if (b && b !== skip && !drinks.some((x) => x.id === b)) {
      drinks.push({ id: b, n: d.n });
      added.push(b);
    }
  }
  return added;
}

function shuffleIds(ids: string[], rng: Rng): string[] {
  const a = ids.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/*
 * The track: five lanes joined by round bends, winding up from the bottom
 * left to the top right. Squares sit at equal steps along it. Coordinates are
 * in a 100 × BOARD_H box (x from the left, y from the top).
 */
const LANES = 6;
const LANE_GAP = 17.5;
const X0 = 14.5;
const X1 = 85.5;
const EDGE = 6.5;
export const BOARD_W = 100;
export const BOARD_H = EDGE * 2 + LANE_GAP * (LANES - 1);
const R = LANE_GAP / 2;
const STRAIGHT = X1 - X0;
const BEND = Math.PI * R;
const TRACK = LANES * STRAIGHT + (LANES - 1) * BEND;
const laneY = (k: number) => BOARD_H - EDGE - k * LANE_GAP;

/** a point at distance d along the track */
function along(d: number): { x: number; y: number } {
  for (let k = 0; k < LANES; k++) {
    const right = k % 2 === 0;
    if (d <= STRAIGHT || k === LANES - 1) {
      const x = right ? X0 + Math.min(d, STRAIGHT) : X1 - Math.min(d, STRAIGHT);
      return { x, y: laneY(k) };
    }
    d -= STRAIGHT;
    if (d <= BEND) {
      const a = d / R;
      const side = right ? 1 : -1;
      return { x: (right ? X1 : X0) + side * R * Math.sin(a), y: laneY(k) - R + R * Math.cos(a) };
    }
    d -= BEND;
  }
  return { x: X1, y: laneY(LANES - 1) };
}

/** Centre of a square, in the 100 × BOARD_H box. */
export function squarePos(i: number): { x: number; y: number } {
  return along((i / BOARD_GOAL) * TRACK);
}

/** The track as an SVG path, in the same box. */
export function trackPath(): string {
  let d = `M${X0},${laneY(0)}`;
  for (let k = 0; k < LANES; k++) {
    const right = k % 2 === 0;
    d += ` L${right ? X1 : X0},${laneY(k)}`;
    if (k < LANES - 1) d += ` A${R},${R} 0 0 ${right ? 0 : 1} ${right ? X1 : X0},${laneY(k + 1)}`;
  }
  return d;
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
    let bag = pub.bag.filter((id) => players.some((p) => p.id === id));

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
      case 'duo': {
        // take two from the bag; refill it (shuffled) when it runs out, so everyone gets a turn
        const ids: string[] = [];
        while (ids.length < Math.min(2, n)) {
          let i = bag.findIndex((id) => !ids.includes(id));
          if (i < 0) {
            bag = [...bag, ...shuffleIds(players.map((p) => p.id), o.rng)];
            i = bag.findIndex((id) => !ids.includes(id));
          }
          ids.push(bag.splice(i, 1)[0]);
        }
        for (const id of ids) drinks.push({ id, n: BOARD_SIPS.duo });
        events.push({ k: 'duo', sq: at, id: me.id, ids });
        break;
      }
      case 'rule':
        events.push({ k: sq.k, sq: at, id: me.id });
        break;
      case 'give':
        // the player says out loud who gets the sips: no buttons
        events.push({ k: 'give', sq: at, id: me.id });
        break;
      case 'swap': {
        // with whoever leads; the leader swaps with whoever is last
        const others = players.filter((p) => p.id !== me.id);
        if (!others.length) {
          events.push({ k: 'swap', sq: at, id: me.id });
          break;
        }
        const far = (a: Player, b: Player) => (pos[b.id] ?? 0) - (pos[a.id] ?? 0);
        const leader = others.slice().sort(far)[0];
        const target = (pos[leader.id] ?? 0) > end ? leader : others.slice().sort(far)[others.length - 1];
        const mine0 = pos[me.id];
        pos[me.id] = pos[target.id] ?? 0;
        pos[target.id] = mine0;
        events.push({ k: 'swap', sq: at, id: me.id, target: target.id });
        break;
      }
      case 'buddy':
        // the only choice in the game: pick your drinking buddy
        events.push({ k: 'buddy', sq: at, id: me.id });
        if (n > 1) phase = 'pick';
        break;
      case 'category':
        events.push({ k: 'category', sq: at, id: me.id, ch: randInt(o.rng, BOARD_CATEGORIES) });
        break;
      case 'challenge':
        // just do it: whoever refuses drinks 3 (the players sort that out themselves)
        events.push({ k: 'challenge', sq: at, id: me.id, ch: randInt(o.rng, BOARD_CHALLENGES) });
        break;
      case 'start':
        break;
    }
    if (there.length) {
      for (const id of there) drinks.push({ id, n: BOARD_SIPS.bump });
      events.push({ k: 'bump', sq: end, id: me.id, ids: there });
    }
    const along = withBuddies(drinks, pub.buddies, winner);
    if (along.length) events.push({ k: 'along', sq: end, id: me.id, ids: along });
    let turn = pub.turn;
    if (phase === 'roll' && !sameTurn) ({ turn, skip } = nextTurn({ ...pub, skip }, players));
    return {
      pub: { ...pub, pos, die, rolls: pub.rolls + 1, mover: me.id, hops, jump, events, phase, skip, winner, turn, bag, seq: pub.seq + 1 },
      drinks,
    };
  }

  if (act.a === 'boardPick') {
    if (pub.phase !== 'pick' || !me || !mine) return null;
    const ev = pub.events.find((e) => e.k === 'buddy');
    const target = players.find((p) => p.id === act.id);
    if (!ev || !target || target.id === me.id) return null;
    // new pair: both leave any old buddy behind
    const buddies = { ...pub.buddies };
    for (const id of [me.id, target.id]) {
      const old = buddies[id];
      if (old) delete buddies[old];
      delete buddies[id];
    }
    buddies[me.id] = target.id;
    buddies[target.id] = me.id;
    drinks.push({ id: me.id, n: BOARD_SIPS.buddy }, { id: target.id, n: BOARD_SIPS.buddy });
    const events = pub.events.map((e) => (e === ev ? { ...e, target: target.id } : e));
    const { turn, skip } = nextTurn(pub, players);
    return { pub: { ...pub, events, phase: 'roll', turn, skip, buddies, seq: pub.seq + 1 }, drinks };
  }

  return null;
}

/* ---------------- validation of what the host broadcasts ---------------- */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const id = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 64;
const KINDS = new Set<string>(['start', 'goal', 'drink', 'give', 'all', 'neighbors', 'ladder', 'slide', 'again', 'skip', 'duo', 'buddy', 'swap', 'rule', 'challenge', 'category', 'bump', 'along']);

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
  if (!['roll', 'pick', 'done'].includes(v.phase as string)) return null;
  if (!Array.isArray(v.bag) || v.bag.length > 128 || !v.bag.every(id)) return null;
  if (!isObj(v.buddies) || Object.keys(v.buddies).length > 64) return null;
  const buddies: Record<string, string> = {};
  for (const [k, b] of Object.entries(v.buddies)) {
    if (!id(k) || !id(b)) return null;
    buddies[k] = b as string;
  }
  if (!Array.isArray(v.skip) || v.skip.length > 64 || !v.skip.every(id)) return null;
  if (!Array.isArray(v.events) || v.events.length > 4) return null;
  const events: BoardEvent[] = [];
  for (const e of v.events) {
    if (!isObj(e) || !KINDS.has(e.k as string) || !int(e.sq, 0, BOARD_GOAL) || !id(e.id)) return null;
    if (e.target !== undefined && !id(e.target)) return null;
    if (e.ch !== undefined && !int(e.ch, 0, Math.max(BOARD_CHALLENGES, BOARD_CATEGORIES) - 1)) return null;
    if (e.ids !== undefined && !(Array.isArray(e.ids) && e.ids.length <= 64 && e.ids.every(id))) return null;
    events.push({
      k: e.k as BoardEvent['k'],
      sq: e.sq as number,
      id: e.id as string,
      ...(e.target !== undefined ? { target: e.target as string } : {}),
      ...(e.ch !== undefined ? { ch: e.ch as number } : {}),
      ...(e.ids !== undefined ? { ids: (e.ids as string[]).slice() } : {}),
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
    bag: (v.bag as string[]).slice(),
    buddies,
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
    default:
      return null;
  }
}

/** How long the board animates a roll (die, hops, shortcut / slide); drink alerts wait for it. */
/** the die tumbles this long… */
export const BOARD_ROLL_MS = 1700;
/** …then rests a moment before the pawn sets off */
export const BOARD_DIE_MS = BOARD_ROLL_MS + 550;
export const BOARD_HOP_MS = 430;
export const BOARD_JUMP_MS = 1100;
export const boardAnimMs = (pub: BoardPub) =>
  BOARD_DIE_MS + pub.hops.length * BOARD_HOP_MS + (pub.jump !== null ? BOARD_JUMP_MS + 400 : 0) + 450;
