import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './supabase';
import { Room, Player, GameMode, DrinkingMode } from '@/types/game';

export function useRoom(roomCode: string | null) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const roomCodeRef = useRef(roomCode);

  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);

  const fetchRoom = useCallback(async () => {
    const code = roomCodeRef.current;
    if (!code) return;

    try {
      console.log('Fetching room:', code);
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setRoom(data as Room);
        setError(null);
      }
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error fetching room:', errorMsg, err);
    }
  }, []);

  const fetchPlayers = useCallback(async () => {
    const code = roomCodeRef.current;
    if (!code) return;

    try {
      console.log('Fetching players for room:', code);
      const { data: roomData } = await supabase
        .from('rooms')
        .select('id')
        .eq('code', code)
        .maybeSingle();

      if (!roomData) return;

      const { data, error } = await supabase
        .from('room_players')
        .select('*')
        .eq('room_id', roomData.id)
        .order('joined_at', { ascending: true });

      if (error) throw error;
      
      if (data) {
        const playersList: Player[] = data.map((rp: any) => ({
          id: rp.player_id,
          name: rp.player_name,
          colorIndex: rp.color_index,
          isHost: rp.is_host,
          joinedAt: rp.joined_at,
        }));
        setPlayers(playersList);
      }
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error fetching players:', errorMsg, err);
    }
  }, []);

  useEffect(() => {
    if (!roomCode) {
      setLoading(false);
      return;
    }

    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchRoom(), fetchPlayers()]);
      setLoading(false);
    };

    loadData();
  }, [roomCode, fetchRoom, fetchPlayers]);

  useEffect(() => {
    if (!roomCode) return;

    console.log('Setting up room subscription for:', roomCode);

    const roomChannel = supabase
      .channel(`room:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${roomCode}`,
        },
        (payload) => {
          console.log('Room update:', payload);
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setRoom(payload.new as Room);
          } else if (payload.eventType === 'DELETE') {
            setRoom(null);
          }
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up room subscription');
      roomChannel.unsubscribe();
    };
  }, [roomCode]);

  useEffect(() => {
    if (!room?.id) return;

    console.log('Setting up players subscription for room_id:', room.id);

    const playersChannel = supabase
      .channel(`room_players:${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          console.log('Players update for room:', room.id, payload);
          fetchPlayers();
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up players subscription');
      playersChannel.unsubscribe();
    };
  }, [room?.id, fetchPlayers]);

  const createRoom = useCallback(async (code: string, hostId: string): Promise<Room | null> => {
    try {
      console.log('Creating room in database:', { code, hostId });
      
      const { data: existingRoom } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .maybeSingle();

      if (existingRoom) {
        console.log('Room already exists, returning existing room:', existingRoom);
        return existingRoom as Room;
      }

      const { data, error } = await supabase
        .from('rooms')
        .insert({
          code,
          host_id: hostId,
          game_mode: null,
          drinking_mode: null,
          is_game_started: false,
          current_question_index: 0,
          created_at: Date.now(),
          max_players: 30,
        })
        .select()
        .single();

      if (error) {
        console.error('Room creation error:', error);
        throw error;
      }
      
      console.log('Room created successfully:', data);
      setRoom(data as Room);
      return data as Room;
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error creating room:', errorMsg, err);
      alert(`Error creating room: ${errorMsg}`);
      setError(errorMsg);
      return null;
    }
  }, []);

  const joinRoom = useCallback(async (code: string, player: Player): Promise<boolean> => {
    try {
      console.log('=== JOIN ROOM START ===');
      console.log('Code:', code);
      console.log('Player:', JSON.stringify(player, null, 2));
      
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select('id, max_players')
        .eq('code', code)
        .single();

      console.log('Room query result:', { roomData, roomError });

      if (roomError) {
        console.error('Room query error:', roomError);
        throw roomError;
      }
      
      if (!roomData) {
        console.error('Room not found for code:', code);
        throw new Error(`Room not found. Please make sure the room code "${code}" is correct.`);
      }

      console.log('Room found, ID:', roomData.id);

      const { count } = await supabase
        .from('room_players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', roomData.id);

      console.log('Current player count:', count, 'Max players:', roomData.max_players);

      if (count && count >= roomData.max_players) {
        throw new Error('Room is full');
      }

      const { data: existingPlayer } = await supabase
        .from('room_players')
        .select('*')
        .eq('room_id', roomData.id)
        .eq('player_id', player.id)
        .maybeSingle();

      if (existingPlayer) {
        console.log('Player already in room, skipping insert');
        await fetchPlayers();
        return true;
      }

      const playerData = {
        room_id: roomData.id,
        player_id: player.id,
        player_name: player.name,
        color_index: player.colorIndex,
        is_host: player.isHost,
        joined_at: player.joinedAt,
      };

      console.log('Inserting player:', JSON.stringify(playerData, null, 2));

      const { data: insertedPlayer, error: playerError } = await supabase
        .from('room_players')
        .insert(playerData)
        .select()
        .single();

      if (playerError) {
        console.error('Player insert error:', playerError);
        console.error('Full error object:', JSON.stringify(playerError, null, 2));
        throw playerError;
      }
      
      console.log('Player inserted successfully:', insertedPlayer);
      console.log('=== JOIN ROOM SUCCESS ===');
      
      await Promise.all([fetchRoom(), fetchPlayers()]);
      return true;
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('=== JOIN ROOM ERROR ===');
      console.error('Error message:', errorMsg);
      console.error('Full error:', err);
      alert(`Error joining room: ${errorMsg}`);
      setError(errorMsg);
      return false;
    }
  }, [fetchPlayers, fetchRoom]);

  const updateGameConfig = useCallback(async (gameMode: GameMode, drinkingMode: DrinkingMode) => {
    if (!room?.id) return;

    try {
      console.log('Updating game config:', { gameMode, drinkingMode });
      const { error } = await supabase
        .from('rooms')
        .update({ game_mode: gameMode, drinking_mode: drinkingMode })
        .eq('id', room.id);

      if (error) throw error;
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error updating game config:', errorMsg, err);
      setError(errorMsg);
    }
  }, [room?.id]);

  const startGame = useCallback(async () => {
    if (!room?.id) return;

    try {
      console.log('Starting game');
      const { error } = await supabase
        .from('rooms')
        .update({ is_game_started: true })
        .eq('id', room.id);

      if (error) throw error;
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error starting game:', errorMsg, err);
      setError(errorMsg);
    }
  }, [room?.id]);

  const removePlayer = useCallback(async (playerId: string) => {
    if (!room?.id) return false;

    try {
      console.log('Removing player:', playerId, 'from room:', room.id);
      const { error } = await supabase
        .from('room_players')
        .delete()
        .eq('room_id', room.id)
        .eq('player_id', playerId);

      if (error) throw error;
      
      console.log('Player removed successfully');
      await fetchPlayers();
      return true;
    } catch (err: any) {
      const errorMsg = err?.message || err?.error_description || JSON.stringify(err) || 'Unknown error';
      console.error('Error removing player:', errorMsg, err);
      setError(errorMsg);
      return false;
    }
  }, [room?.id, fetchPlayers]);

  const refetch = useCallback(() => {
    fetchRoom();
    fetchPlayers();
  }, [fetchRoom, fetchPlayers]);

  return {
    room,
    players,
    loading,
    error,
    createRoom,
    joinRoom,
    updateGameConfig,
    startGame,
    removePlayer,
    refetch,
  };
}
