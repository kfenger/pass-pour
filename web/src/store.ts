import type { Card, ModeId, Player, Session, Settings } from './game/types';
import { MODES, PLAYER_COLORS } from './game/modes';
import { MAX_CUSTOM, MAX_PLAYERS, cleanCard, cleanName } from './sanitize';
import { detectLang } from './i18n';

/**
 * Everything is stored only in this browser's localStorage. Every read is
 * validated, so corrupted or tampered data falls back to defaults instead of
 * crashing the app.
 */

const KEYS = {
  settings: 'pp.v2.settings',
  players: 'pp.v2.players',
  custom: 'pp.v2.custom',
  session: 'pp.v2.session',
  age: 'pp.v2.age',
  name: 'pp.v2.onlineName',
} as const;

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked (private mode) — the app keeps working in memory */
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const defaultSettings = (): Settings => ({
  level: 2,
  drink: 'sips',
  lang: detectLang(),
  waterEvery: 15,
  sound: true,
  haptics: true,
  theme: 'system',
});

export function loadSettings(): Settings {
  const d = defaultSettings();
  const v = read(KEYS.settings);
  if (!isObj(v)) return d;
  return {
    level: v.level === 1 || v.level === 2 || v.level === 3 ? v.level : d.level,
    // 'sober' (removed) is treated as 'sips'
    drink: v.drink === 'points' ? 'points' : v.drink === 'sips' || v.drink === 'sober' ? 'sips' : d.drink,
    lang: v.lang === 'en' || v.lang === 'no' ? v.lang : d.lang,
    waterEvery: typeof v.waterEvery === 'number' && [0, 10, 15, 25].includes(v.waterEvery) ? v.waterEvery : d.waterEvery,
    sound: typeof v.sound === 'boolean' ? v.sound : d.sound,
    haptics: typeof v.haptics === 'boolean' ? v.haptics : d.haptics,
    theme: v.theme === 'dark' || v.theme === 'light' || v.theme === 'system' ? v.theme : d.theme,
  };
}
export const saveSettings = (s: Settings) => write(KEYS.settings, s);

export function validPlayers(v: unknown): Player[] {
  if (!Array.isArray(v)) return [];
  const out: Player[] = [];
  const seen = new Set<string>();
  for (const p of v) {
    if (!isObj(p) || typeof p.id !== 'string' || p.id.length > 64 || seen.has(p.id)) continue;
    const name = cleanName(p.name);
    if (!name) continue;
    const color = typeof p.color === 'number' && p.color >= 0 && p.color < PLAYER_COLORS.length ? Math.floor(p.color) : 0;
    seen.add(p.id);
    out.push({ id: p.id, name, color });
    if (out.length >= MAX_PLAYERS) break;
  }
  return out;
}
export const loadPlayers = () => validPlayers(read(KEYS.players));
export const savePlayers = (p: Player[]) => write(KEYS.players, p);

export function loadCustom(): string[] {
  const v = read(KEYS.custom);
  if (!Array.isArray(v)) return [];
  return v.map(cleanCard).filter(Boolean).slice(0, MAX_CUSTOM);
}
export const saveCustom = (c: string[]) => write(KEYS.custom, c);

export const loadAgeOk = (): 'drinks' | 'sober' | null => {
  const v = read(KEYS.age);
  return v === 'drinks' || v === 'sober' ? v : null;
};
export const saveAgeOk = (v: 'drinks' | 'sober') => write(KEYS.age, v);

export const loadOnlineName = () => cleanName(read(KEYS.name));
export const saveOnlineName = (n: string) => write(KEYS.name, cleanName(n));

const CARD_KINDS = new Set<Card['kind']>([
  'drink-if', 'never', 'most-likely', 'wyr', 'td-turn', 'truth', 'dare', 'challenge', 'rule', 'category', 'custom', 'hot-seat', 'spin', 'water',
  'snus', 'toast', 'who', 'b2b',
]);

export function validCard(c: unknown): Card | null {
  if (!isObj(c) || typeof c.kind !== 'string' || !CARD_KINDS.has(c.kind as Card['kind'])) return null;
  const s = (k: string, max = 400) => (typeof c[k] === 'string' ? (c[k] as string).slice(0, max) : '');
  switch (c.kind) {
    case 'water':
      return { kind: 'water' };
    case 'snus':
    case 'toast': {
      const n = typeof c.n === 'number' && c.n >= 0 && c.n < 10000 ? Math.floor(c.n) : 0;
      return c.kind === 'snus' ? { kind: 'snus', n, text: s('text') } : { kind: 'toast', n };
    }
    case 'b2b':
      return { kind: 'b2b', a: s('a', 40), b: s('b', 40), text: s('text') };
    case 'wyr':
      return { kind: 'wyr', a: s('a'), b: s('b') };
    case 'td-turn':
      return { kind: 'td-turn', player: s('player', 40) };
    case 'truth':
    case 'dare':
    case 'category':
    case 'spin':
      return { kind: c.kind, player: s('player', 40), text: s('text') };
    case 'hot-seat': {
      const qs = Array.isArray(c.questions) ? c.questions.filter((q): q is string => typeof q === 'string').slice(0, 10).map((q) => q.slice(0, 200)) : [];
      return { kind: 'hot-seat', player: s('player', 40), questions: qs };
    }
    default:
      return { kind: c.kind as 'drink-if', text: s('text') };
  }
}

export function loadSession(): Session | null {
  const v = read(KEYS.session);
  if (!isObj(v) || v.v !== 1) return null;
  if (typeof v.mode !== 'string' || !MODES.some((m) => m.id === v.mode)) return null;
  const history = Array.isArray(v.history) ? v.history.map(validCard).filter((c): c is Card => !!c).slice(-60) : [];
  if (!history.length) return null;
  const pos = typeof v.pos === 'number' ? Math.min(Math.max(0, Math.floor(v.pos)), history.length - 1) : history.length - 1;
  const deck = isObj(v.deck) ? v.deck : {};
  const bags: Record<string, number[]> = {};
  if (isObj(deck.bags)) {
    for (const [k, arr] of Object.entries(deck.bags)) {
      if (Array.isArray(arr)) bags[k] = arr.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 10000);
    }
  }
  const scores: Record<string, number> = {};
  if (isObj(v.scores)) {
    for (const [k, n] of Object.entries(v.scores)) if (typeof n === 'number' && n >= 0) scores[k.slice(0, 64)] = Math.floor(n);
  }
  return {
    v: 1,
    mode: v.mode as ModeId,
    history,
    pos,
    deck: { bags, turn: typeof deck.turn === 'number' ? Math.max(0, Math.floor(deck.turn)) : 0 },
    scores,
    rules: Array.isArray(v.rules) ? v.rules.filter((r): r is string => typeof r === 'string').slice(-3) : [],
    sinceWater: typeof v.sinceWater === 'number' ? v.sinceWater : 0,
    asked: typeof v.asked === 'number' && v.asked >= 0 ? Math.floor(v.asked) : 0,
    thrower: typeof v.thrower === 'string' ? v.thrower.slice(0, 64) : null,
    holder: typeof v.holder === 'string' ? v.holder.slice(0, 64) : null,
    startedAt: typeof v.startedAt === 'number' ? v.startedAt : Date.now(),
  };
}
export const saveSession = (s: Session | null) => write(KEYS.session, s);

export function clearAll() {
  for (const k of Object.values(KEYS)) write(k, null);
}
