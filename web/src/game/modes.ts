import type { ModeId } from './types';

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
}

export const MODES: ModeMeta[] = [
  { id: 'snus', emoji: '🫳', color: '#1F8A70', min: 3, online: false, scoring: true },
  { id: 'mix', emoji: '🎉', color: '#FF7A45', min: 0, online: true, scoring: false },
  { id: 'drink-if', emoji: '🍻', color: '#FF9F0A', min: 0, online: true, scoring: false },
  { id: 'never', emoji: '🙊', color: '#30D158', min: 0, online: true, scoring: false },
  { id: 'most-likely', emoji: '👉', color: '#0A84FF', min: 0, online: true, scoring: false },
  { id: 'wyr', emoji: '⚖️', color: '#BF5AF2', min: 0, online: true, scoring: false },
  { id: 'truth-dare', emoji: '🎭', color: '#FF375F', min: 2, online: true, scoring: true },
  { id: 'b2b', emoji: '🪑', color: '#8E44AD', min: 3, online: false, scoring: false },
  { id: 'hot-seat', emoji: '🔥', color: '#FF453A', min: 2, online: false, scoring: false },
  { id: 'bomb', emoji: '💣', color: '#E5B800', min: 0, online: false, scoring: true },
  { id: 'kings', emoji: '👑', color: '#5E5CE6', min: 0, online: false, scoring: false },
  { id: 'bus', emoji: '🚌', color: '#D35400', min: 0, online: false, scoring: true },
  { id: 'horse', emoji: '🐎', color: '#8B5E3C', min: 2, online: false, scoring: true },
  { id: 'dice', emoji: '🎲', color: '#2C7BE5', min: 3, online: false, scoring: true },
  { id: 'higher-lower', emoji: '🃏', color: '#40C8E0', min: 0, online: false, scoring: true },
  { id: 'spin', emoji: '🍾', color: '#00C7BE', min: 2, online: false, scoring: false },
  { id: 'custom', emoji: '✍️', color: '#AC8E68', min: 0, online: true, scoring: false },
];

export const modeMeta = (id: ModeId): ModeMeta => MODES.find((m) => m.id === id) ?? MODES[0];

/** Player avatar colours */
export const PLAYER_COLORS = [
  '#FF375F', '#FF9F0A', '#FFD60A', '#30D158', '#40C8E0', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF6482', '#AC8E68',
];
