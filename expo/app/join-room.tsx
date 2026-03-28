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

export default function JoinRoomScreen() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleJoinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim()) {
      return;
    }

    setIsJoining(true);
    const code = roomCode.toUpperCase();
    
    console.log('Verifying room exists:', { roomCode: code, playerName });
    
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('id, code, max_players')
        .eq('code', code)
        .maybeSingle();

      if (error) {
        console.error('Room query error:', error);
        alert('Failed to check room. Please try again.');
        setIsJoining(false);
        return;
      }

      if (!data) {
        alert(`Room "${code}" not found. Please check the code and try again.`);
        setIsJoining(false);
        return;
      }

      const { count } = await supabase
        .from('room_players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', data.id);

      if (count && count >= data.max_players) {
        alert('This room is full.');
        setIsJoining(false);
        return;
      }
      
      console.log('Room verified, navigating to lobby');
      const playerId = Math.random().toString(36).substr(2, 9);
      router.push(`/lobby/${code}?name=${encodeURIComponent(playerName)}&isHost=false&playerId=${playerId}` as any);
    } catch (err) {
      console.error('Error joining room:', err);
      alert('Failed to join room. Please try again.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleRoomCodeChange = (text: string) => {
    setRoomCode(text.toUpperCase().replace(/[^A-Z0-9]/g, ''));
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
              <Text style={styles.title}>Join Room</Text>
              <Text style={styles.subtitle}>
                Enter the room code to join the party
              </Text>
            </View>

            <View style={styles.formContainer}>
              <Card style={styles.card} elevated>
                <Text style={styles.label}>ROOM CODE</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ABC123"
                  placeholderTextColor={Colors.textSecondary}
                  value={roomCode}
                  onChangeText={handleRoomCodeChange}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={6}
                  returnKeyType="next"
                />
              </Card>

              <Card style={styles.card} elevated>
                <Text style={styles.label}>YOUR NAME</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your name"
                  placeholderTextColor={Colors.textSecondary}
                  value={playerName}
                  onChangeText={setPlayerName}
                  maxLength={20}
                  returnKeyType="done"
                  onSubmitEditing={handleJoinRoom}
                />
              </Card>
            </View>

            <View style={styles.footer}>
              <Button
                title="Join Room"
                onPress={handleJoinRoom}
                variant="primary"
                disabled={!playerName.trim() || roomCode.length !== 6}
                loading={isJoining}
                testID="join-button"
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
  formContainer: {
    gap: 20,
  },
  card: {
    marginTop: 20,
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
  footer: {
    paddingBottom: 40,
  },
});
