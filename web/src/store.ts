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
  soundSilent: true,
  haptics: true,
  theme: 'system',
  penaltyScale: 1,
  sameDouble: false,
  opusPenalty: 5,
  // the drop in Eric Prydz – Opus (album version, 9:03) hits at 3:43.8
  opusDrop: 224,
  opusDice: 0,
  opusMusic: 'file',
  ringPen: 2,
  kingsFour: 'floor',
});

export function loadSettings(): Settings {
  const d = defaultSettings();
  const v = read(KEYS.settings);
  if (!isObj(v)) return d;
  return {
    level: v.level === 1 || v.level === 2 || v.level === 3 ? v.level : d.level,
    // the alcohol-free modes were removed: always sips
    drink: 'sips',
    lang: v.lang === 'en' || v.lang === 'no' ? v.lang : d.lang,
    waterEvery: typeof v.waterEvery === 'number' && [0, 10, 15, 25].includes(v.waterEvery) ? v.waterEvery : d.waterEvery,
    sound: typeof v.sound === 'boolean' ? v.sound : d.sound,
    soundSilent: typeof v.soundSilent === 'boolean' ? v.soundSilent : d.soundSilent,
    haptics: typeof v.haptics === 'boolean' ? v.haptics : d.haptics,
    theme: v.theme === 'dark' || v.theme === 'light' || v.theme === 'system' ? v.theme : d.theme,
    penaltyScale: v.penaltyScale === 2 || v.penaltyScale === 3 ? v.penaltyScale : 1,
    sameDouble: v.sameDouble === true,
    opusPenalty: typeof v.opusPenalty === 'number' && v.opusPenalty >= 1 && v.opusPenalty <= 10 ? Math.round(v.opusPenalty) : d.opusPenalty,
    opusDrop: typeof v.opusDrop === 'number' && v.opusDrop >= 20 && v.opusDrop <= 900 && v.opusDrop !== 223 ? Math.round(v.opusDrop) : d.opusDrop,
    opusDice: v.opusDice === 1 || v.opusDice === 2 ? v.opusDice : 0,
    // older versions stored true (app track) / false (own song)
    opusMusic: v.opusMusic === 'own' || v.opusMusic === false ? 'own' : v.opusMusic === 'yt' ? 'yt' : 'file',
    ringPen: v.ringPen === 1 || v.ringPen === 3 ? v.ringPen : 2,
    kingsFour: v.kingsFour === 'girls' ? 'girls' : 'floor',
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

/** Only an 18+ confirmation counts (older "sober" answers ask again). */
export const loadAgeOk = (): 'drinks' | null => (read(KEYS.age) === 'drinks' ? 'drinks' : null);
export const saveAgeOk = (v: 'drinks') => write(KEYS.age, v);

export const loadOnlineName = () => cleanName(read(KEYS.name));
export const saveOnlineName = (n: string) => write(KEYS.name, cleanName(n));

const CARD_KINDS = new Set<Card['kind']>([
  'drink-if', 'never', 'most-likely', 'wyr', 'td-turn', 'truth', 'dare', 'challenge', 'rule', 'category', 'custom', 'hot-seat', 'spin', 'water',
  'snus', 'toast', 'who', 'b2b', 'xmas', 'quiz', 'santa', 'santa-pen', 'chaos',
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
    case 'xmas':
    case 'santa':
    case 'santa-pen':
      return { kind: c.kind, player: s('player', 40), text: s('text') };
    case 'quiz':
      return { kind: 'quiz', player: s('player', 40), q: s('q'), a: s('a', 200) };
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

function validGifts(v: unknown): Session['gifts'] {
  const out: NonNullable<Session['gifts']> = {};
  if (!isObj(v)) return out;
  for (const [k, list] of Object.entries(v)) {
    if (!Array.isArray(list)) continue;
    out[k.slice(0, 64)] = list.filter((g): g is 'cancel' | 'give' | 'skip' | 'force' => g === 'cancel' || g === 'give' || g === 'skip' || g === 'force').slice(0, 10);
  }
  return out;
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
    santa: typeof v.santa === 'string' ? v.santa.slice(0, 64) : null,
    santaLeft: typeof v.santaLeft === 'number' ? Math.max(0, Math.min(20, Math.floor(v.santaLeft))) : 0,
    gifts: validGifts(v.gifts),
    startedAt: typeof v.startedAt === 'number' ? v.startedAt : Date.now(),
  };
}
export const saveSession = (s: Session | null) => write(KEYS.session, s);

export function clearAll() {
  for (const k of Object.values(KEYS)) write(k, null);
}
