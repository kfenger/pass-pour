import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useGame } from '@/contexts/GameContext';
import { useRoom } from '@/lib/useRoom';
import { supabase } from '@/lib/supabase';
import { DrinkIfQuestion } from '@/types/game';
import { useLanguage } from '@/contexts/LanguageContext';

export default function CreateQuestionsScreen() {
  const router = useRouter();
  const { roomCode } = useLocalSearchParams<{ roomCode: string }>();
  const { currentPlayer, currentRoom } = useGame();
  const { room } = useRoom(roomCode);
  const { t } = useLanguage();
  const [questionText, setQuestionText] = useState('');
  const [customQuestions, setCustomQuestions] = useState<DrinkIfQuestion[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCustomQuestions = useCallback(async () => {
    if (!room?.id) return;

    try {
      const { data, error } = await supabase
        .from('custom_questions')
        .select('*')
        .eq('room_id', room.id)
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data) {
        const questions: DrinkIfQuestion[] = data.map((q: any) => ({
          id: q.id,
          text: q.question_text,
          category: 'everyone',
          isCustom: true,
        }));
        setCustomQuestions(questions);
      }
    } catch (err: any) {
      console.error('Error fetching custom questions:', err);
    }
  }, [room?.id]);

  useEffect(() => {
    if (!room?.id) return;

    fetchCustomQuestions();

    const channel = supabase
      .channel(`custom_questions:${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'custom_questions',
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          console.log('Custom questions updated');
          fetchCustomQuestions();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [room?.id, fetchCustomQuestions]);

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
          console.log('Room update:', payload);
          if (payload.new) {
            if (!currentPlayer.isHost) {
              if (payload.new.is_game_started) {
                console.log('Game started, redirecting to game');
                router.replace(`/game/${roomCode}` as any);
              } else if (!payload.new.game_mode || !payload.new.drinking_mode) {
                console.log('Host reset game config, redirecting to lobby');
                router.replace(`/lobby/${roomCode}` as any);
              }
            } else {
              if (payload.new.is_game_started) {
                console.log('Game started, redirecting to game');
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

  const handleAddQuestion = async () => {
    if (!questionText.trim() || !room?.id) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('custom_questions')
        .insert({
          room_id: room.id,
          question_text: questionText.trim(),
          created_by: currentPlayer?.id || 'anonymous',
          created_at: Date.now(),
        });

      if (error) throw error;

      setQuestionText('');
      console.log('Question added successfully');
    } catch (err: any) {
      console.error('Error adding question:', err);
      Alert.alert(t.common.error, 'Failed to add question. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!currentPlayer?.isHost) return;

    try {
      const { error } = await supabase
        .from('custom_questions')
        .delete()
        .eq('id', questionId);

      if (error) throw error;
      console.log('Question deleted successfully');
    } catch (err: any) {
      console.error('Error deleting question:', err);
      Alert.alert(t.common.error, 'Failed to delete question. Please try again.');
    }
  };

  const handleStartGame = async () => {
    if (!currentPlayer?.isHost || !room?.id) return;

    if (customQuestions.length < 5) {
      Alert.alert(
        'Not Enough Questions',
        'Please add at least 5 questions before starting the game.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const { error } = await supabase
        .from('rooms')
        .update({ is_game_started: true })
        .eq('id', room.id);

      if (error) throw error;

      console.log('Starting custom questions game');
      router.replace(`/game/${roomCode}` as any);
    } catch (err: any) {
      console.error('Error starting game:', err);
      Alert.alert('Error', 'Failed to start game. Please try again.');
    }
  };

  const displayRoom = currentRoom || room;

  if (!displayRoom || !currentPlayer) {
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
        <KeyboardAvoidingView 
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <ArrowLeft size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Text style={styles.title}>{t.customQuestions.title}</Text>
              <Text style={styles.subtitle}>
                {t.customQuestions.subtitle}
              </Text>
            </View>

            <Card style={styles.inputCard}>
              <Text style={styles.cardTitle}>{t.customQuestions.addButton}</Text>
              <Text style={styles.cardSubtitle}>
                {t.customQuestions.subtitle}
              </Text>
              
              <TextInput
                style={styles.input}
                placeholder={t.customQuestions.placeholder}
                placeholderTextColor={Colors.textSecondary}
                value={questionText}
                onChangeText={setQuestionText}
                multiline
                maxLength={150}
              />
              
              <TouchableOpacity
                style={[styles.addButton, !questionText.trim() && styles.addButtonDisabled]}
                onPress={handleAddQuestion}
                disabled={!questionText.trim() || loading}
              >
                <LinearGradient
                  colors={questionText.trim() ? [Colors.primary, '#E63462'] : [Colors.border, Colors.surface]}
                  style={styles.addButtonGradient}
                >
                  <Plus size={20} color={Colors.textPrimary} />
                  <Text style={styles.addButtonText}>
                    {loading ? t.common.loading : t.customQuestions.addButton}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </Card>

            <Card style={styles.questionsCard}>
              <View style={styles.questionsHeader}>
                <Text style={styles.questionsTitle}>
                  {customQuestions.length} {t.customQuestions.questionsInBank}
                </Text>
                {customQuestions.length < 5 && (
                  <Text style={styles.minQuestionsText}>
                    Min 5 required
                  </Text>
                )}
              </View>

              {customQuestions.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>
                    {t.customQuestions.waitingForQuestions}
                  </Text>
                </View>
              ) : (
                <View style={styles.questionsList}>
                  {customQuestions.map((question, index) => (
                    <View key={question.id} style={styles.questionItem}>
                      <View style={styles.questionNumber}>
                        <Text style={styles.questionNumberText}>{index + 1}</Text>
                      </View>
                      <Text style={styles.questionText}>{question.text}</Text>
                      {currentPlayer.isHost && (
                        <TouchableOpacity
                          onPress={() => handleDeleteQuestion(question.id)}
                          style={styles.deleteButton}
                        >
                          <Trash2 size={16} color={Colors.textSecondary} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </Card>
          </ScrollView>

          <View style={styles.footer}>
            {currentPlayer.isHost ? (
              <Button
                title={`${t.customQuestions.startGame} (${customQuestions.length} ${t.customQuestions.questionsInBank})`}
                onPress={handleStartGame}
                variant="primary"
                disabled={customQuestions.length < 5}
                testID="start-game-button"
              />
            ) : (
              <View style={styles.waitingContainer}>
                <Text style={styles.waitingText}>
                  {t.customQuestions.waitingForQuestions}
                </Text>
                <Text style={styles.waitingSubtext}>
                  {t.customQuestions.addButton}
                </Text>
              </View>
            )}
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
  content: {
    flex: 1,
  },
  topBar: {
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  inputCard: {
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 80,
    marginBottom: 16,
  },
  addButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  questionsCard: {
    marginBottom: 20,
  },
  questionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  questionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  minQuestionsText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  questionsList: {
    gap: 12,
  },
  questionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  questionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionNumberText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  waitingContainer: {
    padding: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waitingText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  waitingSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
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
});
