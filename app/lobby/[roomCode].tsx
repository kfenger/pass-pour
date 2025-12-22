import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Crown, X } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { LanguageSelector } from '@/components/LanguageSelector';
import { useGame } from '@/contexts/GameContext';
import { useRoom } from '@/lib/useRoom';
import { supabase } from '@/lib/supabase';
import { Player } from '@/types/game';
import { useLanguage } from '@/contexts/LanguageContext';

export default function LobbyScreen() {
  const router = useRouter();
  const { roomCode, name, isHost, playerId } = useLocalSearchParams<{
    roomCode: string;
    name: string;
    isHost: string;
    playerId: string;
  }>();
  
  const { currentPlayer, setCurrentPlayer, setCurrentRoom } = useGame();
  const { room, players, loading, joinRoom, removePlayer } = useRoom(roomCode);
  const { t } = useLanguage();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (!isInitialized && name && roomCode && playerId) {
      const initializePlayer = async () => {
        const existingPlayerCount = players.length;
        const newPlayer: Player = {
          id: playerId,
          name: decodeURIComponent(name),
          colorIndex: existingPlayerCount,
          isHost: isHost === 'true',
          joinedAt: Date.now(),
        };

        setCurrentPlayer(newPlayer);
        console.log('Joining room as player:', newPlayer);
        await joinRoom(roomCode, newPlayer);
        setIsInitialized(true);
      };

      initializePlayer();
    }
  }, [name, roomCode, playerId, isHost, isInitialized, players.length, setCurrentPlayer, joinRoom]);

  useEffect(() => {
    if (room) {
      console.log('Setting current room in context:', room);
      setCurrentRoom(room);
    }
  }, [room, setCurrentRoom]);

  useEffect(() => {
    if (!room?.id || !currentPlayer) return;

    const gameChannel = supabase
      .channel(`room_game_state:${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload: any) => {
          console.log('Room update in lobby:', payload);
          if (!currentPlayer.isHost && payload.new) {
            const { game_mode, drinking_mode, is_game_started } = payload.new;
            
            if (game_mode && drinking_mode) {
              console.log('Host configured game, redirecting to:', game_mode);
              
              if (game_mode === 'custom-questions' && !is_game_started) {
                router.replace(`/create-questions/${roomCode}` as any);
              } else if (is_game_started) {
                router.replace(`/game/${roomCode}` as any);
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      gameChannel.unsubscribe();
    };
  }, [room?.id, roomCode, router, currentPlayer]);



  const handleStartGame = () => {
    if (!room || !currentPlayer?.isHost) return;
    
    console.log('Starting game configuration');
    router.push(`/config/${roomCode}` as any);
  };

  const handleLeaveRoom = () => {
    Alert.alert(
      t.lobby.leaveRoom,
      t.lobby.leaveRoomConfirm,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.lobby.leaveRoom,
          style: 'destructive',
          onPress: () => {
            console.log('Leaving room');
            router.replace('/');
          },
        },
      ]
    );
  };

  const handleRemovePlayer = (player: Player) => {
    if (!currentPlayer?.isHost || player.id === currentPlayer.id) return;
    
    Alert.alert(
      t.lobby.removePlayer,
      t.lobby.removePlayerConfirm.replace('{name}', player.name),
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.lobby.removePlayer,
          style: 'destructive',
          onPress: async () => {
            console.log('Removing player:', player.id);
            await removePlayer(player.id);
          },
        },
      ]
    );
  };

  if (loading || !room || !currentPlayer) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[Colors.background, '#1A1033', Colors.background]}
          style={styles.gradient}
        />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>{t.common.loading}</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.background, '#1A1033', Colors.background]}
        style={styles.gradient}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={handleLeaveRoom}
              style={styles.backButton}
            >
              <ArrowLeft size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <LanguageSelector />
          </View>

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Text style={styles.title}>{t.lobby.title}</Text>
              <View style={styles.codeContainer}>
                <Text style={styles.codeLabel}>{t.lobby.roomCode}</Text>
                <View style={styles.codeRow}>
                  <View style={styles.codeTextContainer}>
                    <Text style={styles.code}>{roomCode}</Text>
                  </View>
                  <Image
                    source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${roomCode}` }}
                    style={styles.qrCode}
                  />
                </View>
              </View>
            </View>

            <Card style={styles.playersCard} elevated>
              <View style={styles.playersHeader}>
                <Text style={styles.playersTitle}>
                  {t.lobby.players} ({players.length}/{room.max_players})
                </Text>
              </View>

              <View style={styles.playersList}>
                {players.map((player: Player, index: number) => (
                  <View key={player.id} style={styles.playerItem}>
                    <PlayerAvatar
                      name={player.name}
                      colorIndex={index}
                      size="medium"
                    />
                    <View style={styles.playerInfo}>
                      <View style={styles.playerNameRow}>
                        <Text style={styles.playerName}>{player.name}</Text>
                        {player.isHost && (
                          <View style={styles.hostBadge}>
                            <Crown size={14} color={Colors.secondary} />
                            <Text style={styles.hostText}>{t.lobby.hostBadge}</Text>
                          </View>
                        )}
                      </View>
                      {player.id === currentPlayer.id && (
                        <Text style={styles.youText}>{t.lobby.youLabel}</Text>
                      )}
                    </View>
                    {currentPlayer?.isHost && player.id !== currentPlayer.id && (
                      <TouchableOpacity
                        onPress={() => handleRemovePlayer(player)}
                        style={styles.removeButton}
                      >
                        <X size={18} color={Colors.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>

              {players.length === 1 && currentPlayer.isHost && (
                <View style={styles.waitingContainer}>
                  <Text style={styles.waitingText}>
                    {t.lobby.waitingSolo}
                  </Text>
                  <Text style={styles.waitingSubtext}>
                    {t.lobby.waitingSoloSub}
                  </Text>
                </View>
              )}
            </Card>
          </ScrollView>

          <View style={styles.footer}>
            {currentPlayer.isHost && (
              <Button
                title={t.lobby.startGame}
                onPress={handleStartGame}
                variant="primary"
                testID="start-game-button"
              />
            )}
            {!currentPlayer.isHost && (
              <View style={styles.waitingForHostContainer}>
                <Text style={styles.waitingForHostText}>
                  {t.lobby.waitingForHost}
                </Text>
              </View>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 24,
  },
  codeContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: 8,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  codeTextContainer: {
    flex: 1,
    alignItems: 'center',
  },
  code: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 4,
  },
  qrCode: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  playersCard: {
    marginBottom: 20,
  },
  playersHeader: {
    marginBottom: 20,
  },
  playersTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  playersList: {
    gap: 16,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  playerInfo: {
    flex: 1,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hostText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondary,
  },
  youText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  waitingContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    alignItems: 'center',
  },
  waitingText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  waitingSubtext: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  waitingForHostContainer: {
    padding: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waitingForHostText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
