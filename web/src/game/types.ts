import type { Level } from '../content/types';

export type Lang = 'en' | 'no';
export type ModeId =
  | 'snus'
  | 'mix'
  | 'drink-if'
  | 'never'
  | 'most-likely'
  | 'wyr'
  | 'truth-dare'
  | 'b2b'
  | 'bomb'
  | 'kings'
  | 'higher-lower'
  | 'bus'
  | 'horse'
  | 'dice'
  | 'spin'
  | 'custom'
  | 'opus'
  // Board game
  | 'board'
  // Christmas Party
  | 'jul-mix'
  | 'jul-quiz'
  | 'jul-never'
  | 'jul-likely'
  // Casino (chips)
  | 'c-roulette'
  | 'c-blackjack'
  | 'c-poker'
  | 'c-updown'
  | 'c-highcard'
  | 'c-redblack'
  | 'c-oddeven';

/** The big modes on the start screen. Each has its own games and rules. */
/** yt = the real song on YouTube, file = a song file saved on this phone, app = built-in track, own = your own speaker */
export type OpusMusic = 'yt' | 'file' | 'app' | 'own';

export type AppMode = 'fest' | 'jul' | 'casino' | 'board';

/** sips = drinking (18+), points = alcohol-free: every sip counts as a point */
export type DrinkMode = 'sips' | 'points';
export type Theme = 'system' | 'dark' | 'light';

export interface Player {
  id: string;
  name: string;
  color: number;
}

export interface Settings {
  level: Level;
  drink: DrinkMode;
  lang: Lang;
  /** insert a water-break card every N cards (0 = off) */
  waterEvery: number;
  sound: boolean;
  /** iPhone: sounds even on silent (pauses other music apps) */
  soundSilent: boolean;
  haptics: boolean;
  theme: Theme;
  /** penalty size for party games: 1 = normal, 2 = double (rounded) */
  penaltyScale: 1 | 2 | 3;
  /** Up or Down: same value costs double */
  sameDouble: boolean;
  /** Opus: sips for holding a die at the drop */
  opusPenalty: number;
  /** Opus: seconds from the start of the song to the drop */
  opusDrop: number;
  /** Opus: number of dice (0 = automatic: 2 dice for more than 6 players) */
  opusDice: 0 | 1 | 2;
  /** Opus music: the real song on YouTube, the app's own track, or your own speaker */
  opusMusic: OpusMusic;
  /** Ring of Fire: sips for breaking the ring (1–3) */
  ringPen: number;
  /** Ring of Fire: 4 = floor (last hand down drinks) or girls drink */
  kingsFour: 'floor' | 'girls';
}

export type Card =
  | { kind: 'drink-if'; text: string }
  | { kind: 'never'; text: string }
  | { kind: 'most-likely'; text: string }
  | { kind: 'wyr'; a: string; b: string }
  | { kind: 'td-turn'; player: string }
  | { kind: 'truth'; player: string; text: string }
  | { kind: 'dare'; player: string; text: string }
  | { kind: 'challenge'; text: string }
  | { kind: 'rule'; text: string }
  | { kind: 'category'; player: string; text: string }
  | { kind: 'custom'; text: string }
  | { kind: 'hot-seat'; player: string; questions: string[] }
  | { kind: 'spin'; player: string; text: string }
  | { kind: 'water' }
  | { kind: 'snus'; n: number; text: string }
  | { kind: 'toast'; n: number }
  | { kind: 'who'; text: string }
  | { kind: 'b2b'; a: string; b: string; text: string }
  // Christmas Party
  | { kind: 'xmas'; player: string; text: string }
  | { kind: 'quiz'; player: string; q: string; a: string }
  | { kind: 'santa'; player: string; text: string }
  | { kind: 'santa-pen'; player: string; text: string }
  | { kind: 'chaos'; text: string };

export type CardKind = Card['kind'];

export interface Deck {
  /** shuffled remaining indices per pool, so nothing repeats until a pool is used up */
  bags: Record<string, number[]>;
  /** whose turn it is (index into players) */
  turn: number;
}

export interface Session {
  v: 1;
  mode: ModeId;
  history: Card[];
  pos: number;
  deck: Deck;
  /** sips or points per player id */
  scores: Record<string, number>;
  rules: string[];
  sinceWater: number;
  startedAt: number;
  /** questions asked (Snusboksen, back to back) */
  asked?: number;
  /** Snusboksen: who threw the box last, and who holds it now (player ids) */
  thrower?: string | null;
  holder?: string | null;
  /** Christmas: who is Santa (player id) and for how many more cards */
  santa?: string | null;
  santaLeft?: number;
  /** Christmas: gifts each player holds */
  gifts?: Record<string, ('cancel' | 'give' | 'skip' | 'force')[]>;
}
