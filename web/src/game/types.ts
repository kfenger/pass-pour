import type { Level } from '../content/types';

export type Lang = 'en' | 'no';
export type ModeId =
  | 'mix'
  | 'drink-if'
  | 'never'
  | 'most-likely'
  | 'wyr'
  | 'truth-dare'
  | 'hot-seat'
  | 'bomb'
  | 'kings'
  | 'higher-lower'
  | 'spin'
  | 'custom';

/** sips = drinking, sober = soft drinks, points = no drinking, keep score */
export type DrinkMode = 'sips' | 'sober' | 'points';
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
  haptics: boolean;
  theme: Theme;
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
  | { kind: 'water' };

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
}
