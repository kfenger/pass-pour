import createContextHook from '@nkzw/create-context-hook';
import { useState, useCallback } from 'react';
import { Room, Player } from '@/types/game';

interface GameContextValue {
  currentRoom: Room | null;
  currentPlayer: Player | null;
  setCurrentRoom: (room: Room | null) => void;
  setCurrentPlayer: (player: Player | null) => void;
  leaveRoom: () => void;
}

export const [GameProvider, useGame] = createContextHook<GameContextValue>(() => {
  const [currentRoom, setCurrentRoomState] = useState<Room | null>(null);
  const [currentPlayer, setCurrentPlayerState] = useState<Player | null>(null);

  const setCurrentRoom = useCallback((room: Room | null) => {
    console.log('Setting current room:', room?.code);
    setCurrentRoomState(room);
  }, []);

  const setCurrentPlayer = useCallback((player: Player | null) => {
    console.log('Setting current player:', player?.name);
    setCurrentPlayerState(player);
  }, []);



  const leaveRoom = useCallback(() => {
    console.log('Leaving room');
    setCurrentRoomState(null);
    setCurrentPlayerState(null);
  }, []);

  return {
    currentRoom,
    currentPlayer,
    setCurrentRoom,
    setCurrentPlayer,
    leaveRoom,
  };
});
