import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { supabase } from '@/lib/supabase';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export default function CreateRoomScreen() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateRoom = async () => {
    if (!playerName.trim()) {
      return;
    }

    setIsCreating(true);
    const roomCode = customCode.trim().toUpperCase() || generateRoomCode();
    const playerId = Math.random().toString(36).substr(2, 9);
    
    console.log('=== CREATE ROOM START ===');
    console.log('Room Code:', roomCode);
    console.log('Player Name:', playerName);
    console.log('Player ID:', playerId);
    
    try {
      const roomInsertData = {
        code: roomCode,
        host_id: playerId,
        game_mode: null,
        drinking_mode: null,
        is_game_started: false,
        current_question_index: 0,
        created_at: Date.now(),
        max_players: 30,
      };

      console.log('Inserting room data:', JSON.stringify(roomInsertData, null, 2));

      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .insert(roomInsertData)
        .select()
        .single();

      console.log('Room insert response:', { roomData, roomError });

      if (roomError) {
        console.error('Room creation error:', roomError);
        console.error('Error details:', JSON.stringify(roomError, null, 2));
        alert(`Failed to create room: ${roomError.message || 'Unknown error'}`);
        setIsCreating(false);
        return;
      }
      
      if (!roomData) {
        console.error('No room data returned');
        alert('Failed to create room. No data returned.');
        setIsCreating(false);
        return;
      }

      console.log('Room created successfully:', JSON.stringify(roomData, null, 2));

      const playerInsertData = {
        room_id: roomData.id,
        player_id: playerId,
        player_name: playerName.trim(),
        color_index: 0,
        is_host: true,
        joined_at: Date.now(),
      };

      console.log('Inserting host player:', JSON.stringify(playerInsertData, null, 2));

      const { data: playerData, error: playerError } = await supabase
        .from('room_players')
        .insert(playerInsertData)
        .select()
        .single();

      console.log('Player insert response:', { playerData, playerError });

      if (playerError) {
        console.error('Player creation error:', playerError);
        console.error('Error details:', JSON.stringify(playerError, null, 2));
        alert(`Failed to add player to room: ${playerError.message || 'Unknown error'}`);
        setIsCreating(false);
        return;
      }

      console.log('Host added to room successfully:', JSON.stringify(playerData, null, 2));
      console.log('=== CREATE ROOM SUCCESS ===');
      console.log('Navigating to lobby...');
      
      router.push(`/lobby/${roomCode}?name=${encodeURIComponent(playerName)}&isHost=true&playerId=${playerId}` as any);
    } catch (err) {
      console.error('=== CREATE ROOM ERROR ===');
      console.error('Caught error:', err);
      console.error('Error type:', typeof err);
      console.error('Error stringified:', JSON.stringify(err, null, 2));
      alert(`Failed to create room. Please try again. Error: ${err}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.background, '#1A1033', Colors.background]}
        style={styles.gradient}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.content}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <ArrowLeft size={24} color={Colors.textPrimary} />
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>Create Room</Text>
              <Text style={styles.subtitle}>
                Start a new game and invite your friends
              </Text>
            </View>

            <Card style={styles.card} elevated>
              <Text style={styles.label}>YOUR NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor={Colors.textSecondary}
                value={playerName}
                onChangeText={setPlayerName}
                autoFocus
                maxLength={20}
                returnKeyType="next"
              />
              <Text style={styles.hint}>
                This is how other players will see you
              </Text>
            </Card>

            <Card style={styles.card} elevated>
              <Text style={styles.label}>ROOM CODE (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                placeholder="Leave empty for auto-generated code"
                placeholderTextColor={Colors.textSecondary}
                value={customCode}
                onChangeText={setCustomCode}
                maxLength={6}
                autoCapitalize="characters"
                returnKeyType="done"
                onSubmitEditing={handleCreateRoom}
              />
              <Text style={styles.hint}>
                Create your own code or let us generate one
              </Text>
            </Card>

            <View style={styles.footer}>
              <Button
                title="Create Room"
                onPress={handleCreateRoom}
                variant="primary"
                disabled={!playerName.trim()}
                loading={isCreating}
                testID="create-button"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    justifyContent: 'space-between',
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
  header: {
    alignItems: 'center',
    marginTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    marginTop: 40,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1,
    marginBottom: 12,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hint: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
  },
  footer: {
    paddingBottom: 40,
  },
});
