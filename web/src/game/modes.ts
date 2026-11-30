import type { AppMode, ModeId } from './types';

export interface ModeMeta {
  id: ModeId;
  emoji: string;
  /** tile colour (Apple system palette) */
  color: string;
  /** minimum named players needed */
  min: number;
  /** can be played in an online room */
  online: boolean;
  /** keeps a scoreboard (filled in automatically by the game) */
  scoring: boolean;
  /** which start-screen mode the game belongs to */
  app: AppMode;
  /** online only (needs everyone's phone) */
  onlineOnly?: boolean;
}

const F: AppMode = 'fest';
export const MODES: ModeMeta[] = [
  // Fest — general party / drinking games
  { id: 'snus', emoji: '🫳', color: '#1F8A70', min: 3, online: false, scoring: true, app: F },
  { id: 'mix', emoji: '🎉', color: '#FF7A45', min: 0, online: true, scoring: false, app: F },
  { id: 'drink-if', emoji: '🍻', color: '#FF9F0A', min: 0, online: true, scoring: false, app: F },
  { id: 'never', emoji: '🙊', color: '#30D158', min: 0, online: true, scoring: false, app: F },
  { id: 'most-likely', emoji: '👉', color: '#0A84FF', min: 0, online: true, scoring: false, app: F },
  { id: 'wyr', emoji: '⚖️', color: '#BF5AF2', min: 0, online: true, scoring: false, app: F },
  { id: 'truth-dare', emoji: '🎭', color: '#FF375F', min: 2, online: true, scoring: true, app: F },
  { id: 'higher-lower', emoji: '🃏', color: '#40C8E0', min: 2, online: true, scoring: true, app: F },
  { id: 'opus', emoji: '🎵', color: '#8E2DE2', min: 3, online: true, scoring: true, app: F },
  { id: 'b2b', emoji: '🪑', color: '#8E44AD', min: 3, online: false, scoring: false, app: F },
  { id: 'hot-seat', emoji: '🔥', color: '#FF453A', min: 2, online: false, scoring: false, app: F },
  { id: 'bomb', emoji: '💣', color: '#E5B800', min: 0, online: false, scoring: true, app: F },
  { id: 'kings', emoji: '👑', color: '#5E5CE6', min: 0, online: true, scoring: false, app: F },
  { id: 'bus', emoji: '🚌', color: '#D35400', min: 0, online: true, scoring: true, app: F },
  { id: 'dice', emoji: '🎲', color: '#2C7BE5', min: 3, online: true, scoring: true, app: F },
  { id: 'spin', emoji: '🍾', color: '#00C7BE', min: 2, online: false, scoring: false, app: F },
  { id: 'custom', emoji: '✍️', color: '#AC8E68', min: 0, online: true, scoring: false, app: F },
  // Christmas Party
  { id: 'jul-mix', emoji: '🎄', color: '#C0392B', min: 2, online: false, scoring: true, app: 'jul' },
  { id: 'jul-quiz', emoji: '❄️', color: '#2471A3', min: 2, online: false, scoring: true, app: 'jul' },
  { id: 'jul-never', emoji: '🎅', color: '#1E8449', min: 0, online: false, scoring: false, app: 'jul' },
  { id: 'jul-likely', emoji: '🦌', color: '#A04000', min: 3, online: false, scoring: false, app: 'jul' },
  // Casino — virtual chips, built for playing together on everyone's phone
  { id: 'c-roulette', emoji: '🎡', color: '#922B21', min: 1, online: true, scoring: false, app: 'casino' },
  { id: 'c-blackjack', emoji: '🂡', color: '#1D3557', min: 1, online: true, scoring: false, app: 'casino' },
  { id: 'c-poker', emoji: '♠️', color: '#0B6E4F', min: 2, online: true, scoring: false, app: 'casino' },
  { id: 'horse', emoji: '🐎', color: '#8B5E3C', min: 1, online: true, scoring: false, app: 'casino' },
  { id: 'c-highcard', emoji: '👑', color: '#7D3C98', min: 2, online: true, scoring: false, app: 'casino' },
  { id: 'c-updown', emoji: '🃏', color: '#117A65', min: 1, online: true, scoring: false, app: 'casino' },
  { id: 'c-redblack', emoji: '🟥', color: '#B03A2E', min: 1, online: true, scoring: false, app: 'casino' },
  { id: 'c-oddeven', emoji: '🎲', color: '#1F618D', min: 1, online: true, scoring: false, app: 'casino' },
  // Børsen
  { id: 'borsen', emoji: '📈', color: '#0E6655', min: 3, online: true, scoring: true, app: 'borsen', onlineOnly: true },
];

export const APP_MODES: { id: AppMode; emoji: string; color: string }[] = [
  { id: 'fest', emoji: '🎉', color: '#FF7A45' },
  { id: 'jul', emoji: '🎄', color: '#C0392B' },
  { id: 'casino', emoji: '🎰', color: '#117A65' },
  { id: 'borsen', emoji: '📈', color: '#0E6655' },
];

export const modesFor = (app: AppMode) => MODES.filter((m) => m.app === app);
export const isCasino = (id: ModeId) => id.startsWith('c-') || id === 'horse';


export const modeMeta = (id: ModeId): ModeMeta => MODES.find((m) => m.id === id) ?? MODES[0];

/** Player avatar colours */
export const PLAYER_COLORS = [
  '#FF375F', '#FF9F0A', '#FFD60A', '#30D158', '#40C8E0', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF6482', '#AC8E68',
];
