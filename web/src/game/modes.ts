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
}

export const MODES: ModeMeta[] = [
  { id: 'mix', emoji: '🎉', color: '#FF7A45', min: 0, online: true },
  { id: 'drink-if', emoji: '🍻', color: '#FF9F0A', min: 0, online: true },
  { id: 'never', emoji: '🙊', color: '#30D158', min: 0, online: true },
  { id: 'most-likely', emoji: '👉', color: '#0A84FF', min: 0, online: true },
  { id: 'wyr', emoji: '⚖️', color: '#BF5AF2', min: 0, online: true },
  { id: 'truth-dare', emoji: '🎭', color: '#FF375F', min: 2, online: true },
  { id: 'hot-seat', emoji: '🔥', color: '#FF453A', min: 2, online: false },
  { id: 'bomb', emoji: '💣', color: '#E5B800', min: 0, online: false },
  { id: 'kings', emoji: '👑', color: '#5E5CE6', min: 0, online: false },
  { id: 'higher-lower', emoji: '🃏', color: '#40C8E0', min: 0, online: false },
  { id: 'spin', emoji: '🍾', color: '#00C7BE', min: 2, online: false },
  { id: 'custom', emoji: '✍️', color: '#AC8E68', min: 0, online: true },
];

export const modeMeta = (id: ModeId): ModeMeta => MODES.find((m) => m.id === id) ?? MODES[0];

/** Player avatar colours */
export const PLAYER_COLORS = [
  '#FF375F', '#FF9F0A', '#FFD60A', '#30D158', '#40C8E0', '#0A84FF', '#5E5CE6', '#BF5AF2', '#FF6482', '#AC8E68',
];
