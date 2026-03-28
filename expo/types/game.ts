export type DrinkingMode = 'sips' | 'points' | 'dares' | 'none';

export type GameMode = 'drink-if' | 'most-likely' | 'never-have-i' | 'truth-or-dare' | 'would-you-rather' | 'custom-questions';

export interface Player {
  id: string;
  name: string;
  colorIndex: number;
  isHost: boolean;
  joinedAt: number;
}

export interface Room {
  id: string;
  code: string;
  host_id: string;
  game_mode: GameMode | null;
  drinking_mode: DrinkingMode | null;
  is_game_started: boolean;
  current_question_index: number;
  created_at: number;
  max_players: number;
}

export interface RoomPlayer {
  id: string;
  room_id: string;
  player_id: string;
  player_name: string;
  color_index: number;
  is_host: boolean;
  joined_at: number;
}

export interface DrinkIfQuestion {
  id: string;
  text: string;
  category: 'mixed' | 'everyone' | 'friends' | 'wild' | 'deep';
  isCustom?: boolean;
}
