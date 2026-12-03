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
  /** which start-screen mode the game belongs to */
  app: AppMode;
  /** online only (needs everyone's phone) */
  onlineOnly?: boolean;
  /** the playable version is not ready yet — shown greyed out ("coming soon") */
  soon?: boolean;
}

const F: AppMode = 'fest';
export const MODES: ModeMeta[] = [
  // Fest — general party / drinking games
  { id: 'snus', emoji: '🥏', color: '#1F8A70', min: 0, online: false, app: F },
  { id: 'mix', emoji: '🍹', color: '#E6397A', min: 0, online: true, app: F },
  { id: 'drink-if', emoji: '🍺', color: '#F5A623', min: 0, online: true, app: F },
  { id: 'never', emoji: '🙅', color: '#30B0C7', min: 0, online: true, app: F },
  { id: 'most-likely', emoji: '👉', color: '#0A84FF', min: 0, online: true, app: F },
  { id: 'wyr', emoji: '⚖️', color: '#AF52DE', min: 0, online: true, app: F },
  { id: 'truth-dare', emoji: '🌰', color: '#C46A2B', min: 2, online: true, app: F },
  { id: 'higher-lower', emoji: '↕️', color: '#32ADE6', min: 2, online: true, app: F },
  { id: 'opus', emoji: '🎵', color: '#7D3CF0', min: 3, online: true, app: F },
  { id: 'b2b', emoji: '👥', color: '#5856D6', min: 3, online: false, app: F },
  { id: 'bomb', emoji: '💣', color: '#FF453A', min: 0, online: false, app: F },
  { id: 'kings', emoji: '🔥', color: '#E8590C', min: 0, online: false, app: F, soon: true },
  { id: 'bus', emoji: '🚌', color: '#F2A900', min: 0, online: true, app: F },
  { id: 'dice', emoji: '🎲', color: '#007AFF', min: 3, online: true, app: F },
  { id: 'spin', emoji: '🍾', color: '#00C7BE', min: 2, online: false, app: F },
  { id: 'custom', emoji: '✍️', color: '#A2845E', min: 2, online: true, app: F, onlineOnly: true },
  // Christmas Party
  { id: 'jul-mix', emoji: '🎄', color: '#B3261E', min: 2, online: false, app: 'jul' },
  { id: 'jul-quiz', emoji: '❄️', color: '#1F5F8B', min: 2, online: false, app: 'jul' },
  { id: 'jul-never', emoji: '🎅', color: '#1E6B45', min: 0, online: false, app: 'jul' },
  { id: 'jul-likely', emoji: '🦌', color: '#8D5524', min: 3, online: false, app: 'jul' },
  // Casino — virtual chips, built for playing together on everyone's phone
  { id: 'c-roulette', emoji: '🔴', color: '#B71C1C', min: 1, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-blackjack', emoji: '🃏', color: '#1D3557', min: 1, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-poker', emoji: '♠️', color: '#14532D', min: 2, online: true, app: 'casino', onlineOnly: true },
  { id: 'horse', emoji: '🏇', color: '#8B5E3C', min: 1, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-highcard', emoji: '🔝', color: '#6C3483', min: 2, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-updown', emoji: '↕️', color: '#117A65', min: 1, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-redblack', emoji: '♦️', color: '#922B21', min: 1, online: true, app: 'casino', onlineOnly: true },
  { id: 'c-oddeven', emoji: '🎲', color: '#1F618D', min: 1, online: true, app: 'casino', onlineOnly: true },
  // Board game — one big drinking board game, everyone on their own phone
  { id: 'board', emoji: '🎲', color: '#6C3FD1', min: 2, online: true, app: 'board' },
];

export const APP_MODES: { id: AppMode; emoji: string; color: string }[] = [
  { id: 'fest', emoji: '🎉', color: '#FF7A45' },
  { id: 'jul', emoji: '🎄', color: '#B3261E' },
  { id: 'casino', emoji: '🎰', color: '#117A65' },
  { id: 'board', emoji: '🎲', color: '#6C3FD1' },
];

export const modesFor = (app: AppMode) => MODES.filter((m) => m.app === app);

export const modeMeta = (id: ModeId): ModeMeta => MODES.find((m) => m.id === id) ?? MODES[0];

/** Player avatar colours */
export const PLAYER_COLORS = [
  '#FF375F', '#FF9F0A', '#FFD60A', '#30D158', '#40C8E0', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF6482', '#AC8E68',
];
