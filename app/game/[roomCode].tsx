import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { useGame } from '@/contexts/GameContext';
import { useRoom } from '@/lib/useRoom';
import { supabase } from '@/lib/supabase';
import { DRINK_IF_QUESTIONS, MOST_LIKELY_QUESTIONS, NEVER_HAVE_I_QUESTIONS, WOULD_YOU_RATHER_QUESTIONS, DRINKING_MODE_INFO, WouldYouRatherQuestion } from '@/constants/questions';
import { useLanguage } from '@/contexts/LanguageContext';

export default function GameScreen() {
  const router = useRouter();
  const { roomCode } = useLocalSearchParams<{ roomCode: string }>();
  const { currentRoom, currentPlayer, setCurrentRoom } = useGame();
  const { room, loading } = useRoom(roomCode);
  const { t, language } = useLanguage();

  const [cardAnimation] = useState(new Animated.Value(0));
  const [questions, setQuestions] = useState<any[]>([]);
  const [isHost, setIsHost] = useState(false);
  
  const displayRoom = currentRoom || room;
  const currentQuestionIndex = displayRoom?.current_question_index || 0;

  useEffect(() => {
    if (room && !currentRoom) {
      console.log('Setting room from useRoom hook:', room);
      setCurrentRoom(room);
    }
  }, [room, currentRoom, setCurrentRoom]);

  useEffect(() => {
    if (currentPlayer && room) {
      setIsHost(currentPlayer.id === room.host_id);
    }
  }, [currentPlayer, room]);

  useEffect(() => {
    const loadQuestions = async () => {
      if (!displayRoom?.game_mode) return;

      if (displayRoom.game_mode === 'custom-questions') {
        if (!displayRoom?.id) return;
        try {
          const { data, error } = await supabase
            .from('custom_questions')
            .select('*')
            .eq('room_id', displayRoom.id)
            .order('created_at', { ascending: true });

          if (error) throw error;

          if (data && data.length > 0) {
            const customQuestions = data.map((q: any) => ({
              id: q.id,
              text: q.question_text,
              category: 'everyone' as const,
              isCustom: true,
            }));
            setQuestions(customQuestions);
            console.log('Loaded custom questions:', customQuestions.length);
          }
        } catch (err: any) {
          console.error('Error loading custom questions:', err);
        }
      } else if (displayRoom.game_mode === 'drink-if') {
        setQuestions(DRINK_IF_QUESTIONS[language]);
      } else if (displayRoom.game_mode === 'most-likely') {
        setQuestions(MOST_LIKELY_QUESTIONS[language]);
      } else if (displayRoom.game_mode === 'never-have-i') {
        setQuestions(NEVER_HAVE_I_QUESTIONS[language]);
      } else if (displayRoom.game_mode === 'would-you-rather') {
        setQuestions(WOULD_YOU_RATHER_QUESTIONS[language]);
      }
    };

    loadQuestions();
  }, [displayRoom?.id, displayRoom?.game_mode, language]);

  useEffect(() => {
    Animated.spring(cardAnimation, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, [currentQuestionIndex, cardAnimation]);

  useEffect(() => {
    if (!room?.id) return;

    const gameStateChannel = supabase
      .channel(`game_state:${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload: any) => {
          console.log('Game state update:', payload);
          if (payload.new) {
            setCurrentRoom(payload.new as any);
            
            if (!isHost) {
              if (!payload.new.is_game_started) {
                console.log('Game ended by host, redirecting to lobby');
                router.replace(`/lobby/${roomCode}` as any);
              } else if (!payload.new.game_mode || !payload.new.drinking_mode) {
                console.log('Host reset game config, redirecting to lobby');
                router.replace(`/lobby/${roomCode}` as any);
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      gameStateChannel.unsubscribe();
    };
  }, [room?.id, roomCode, router, isHost, setCurrentRoom]);
  
  if (loading || !displayRoom || !currentPlayer) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[Colors.background, '#1A1033', Colors.background]}
          style={styles.gradient}
        />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>{t.game.loadingGame}</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const drinkingModeInfo = displayRoom.drinking_mode 
    ? DRINKING_MODE_INFO[displayRoom.drinking_mode]
    : DRINKING_MODE_INFO.sips;

  const handleNextQuestion = async () => {
    if (!isHost || !displayRoom?.id) return;

    const nextIndex = Math.min(currentQuestionIndex + 1, questions.length - 1);
    
    try {
      const { error } = await supabase
        .from('rooms')
        .update({ current_question_index: nextIndex })
        .eq('id', displayRoom.id);

      if (error) throw error;
    } catch (err) {
      console.error('Error updating question index:', err);
    }
  };

  const handlePreviousQuestion = async () => {
    if (!isHost || !displayRoom?.id) return;

    const prevIndex = Math.max(currentQuestionIndex - 1, 0);
    
    try {
      const { error } = await supabase
        .from('rooms')
        .update({ current_question_index: prevIndex })
        .eq('id', displayRoom.id);

      if (error) throw error;
    } catch (err) {
      console.error('Error updating question index:', err);
    }
  };

  const handleEndGame = async () => {
    if (!isHost || !displayRoom?.id) return;

    Alert.alert(
      t.game.endGame,
      t.game.endGameConfirm,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.game.endGame,
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('rooms')
                .update({ 
                  is_game_started: false,
                  current_question_index: 0,
                  game_mode: null,
                  drinking_mode: null,
                })
                .eq('id', displayRoom.id);

              if (error) throw error;
              router.replace(`/lobby/${roomCode}` as any);
            } catch (err) {
              console.error('Error ending game:', err);
              Alert.alert(t.common.error, t.game.errorEndingGame);
            }
          },
        },
      ]
    );
  };

  const cardTransform = {
    transform: [
      {
        scale: cardAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [0.8, 1],
        }),
      },
      {
        rotateZ: cardAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: ['-5deg', '0deg'],
        }),
      },
    ],
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.background, '#1A1033', Colors.background]}
        style={styles.gradient}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            {isHost ? (
              <TouchableOpacity
                onPress={handleEndGame}
                style={styles.endButton}
              >
                <X size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            ) : (
              <View style={styles.endButton} />
            )}

            <View style={styles.modeIndicator}>
              <Text style={styles.modeEmoji}>{drinkingModeInfo.emoji}</Text>
              <Text style={styles.modeText}>{drinkingModeInfo.label}</Text>
            </View>

            <View style={styles.progressContainer}>
              <Text style={styles.progressText}>
                {currentQuestionIndex + 1}/{questions.length}
              </Text>
            </View>
          </View>

          <View style={styles.gameContainer}>
            <Animated.View style={[styles.card, cardTransform]}>
              <LinearGradient
                colors={[Colors.surface, Colors.surfaceLight]}
                style={styles.cardGradient}
              >
                <Text style={styles.cardTitle}>
                  {displayRoom.game_mode === 'drink-if' && t.game.drinkIf}
                  {displayRoom.game_mode === 'most-likely' && t.game.mostLikely}
                  {displayRoom.game_mode === 'never-have-i' && t.game.neverHaveI}
                  {displayRoom.game_mode === 'would-you-rather' && t.game.wouldYouRather}
                  {displayRoom.game_mode === 'custom-questions' && t.game.drinkIf}
                </Text>
                {displayRoom.game_mode === 'would-you-rather' ? (
                  <View style={styles.wouldYouRatherContainer}>
                    <View style={styles.optionContainer}>
                      <Text style={styles.optionLabel}>{t.game.optionA}</Text>
                      <Text style={styles.cardQuestion}>{(currentQuestion as WouldYouRatherQuestion).optionA}</Text>
                    </View>
                    <Text style={styles.vsText}>VS</Text>
                    <View style={styles.optionContainer}>
                      <Text style={styles.optionLabel}>{t.game.optionB}</Text>
                      <Text style={styles.cardQuestion}>{(currentQuestion as WouldYouRatherQuestion).optionB}</Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.cardQuestion}>{currentQuestion.text}</Text>
                )}

                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>
                    {currentQuestion.category.toUpperCase()}
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>

            {isHost && (
              <View style={styles.navigationRow}>
                <TouchableOpacity
                  onPress={handlePreviousQuestion}
                  style={[
                    styles.navButton,
                    currentQuestionIndex === 0 && styles.navButtonDisabled,
                  ]}
                  disabled={currentQuestionIndex === 0}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={[Colors.surface, Colors.surfaceLight]}
                    style={styles.navButtonGradient}
                  >
                    <ChevronLeft size={28} color={Colors.textPrimary} />
                    <Text style={styles.navButtonText}>{t.game.previous}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNextQuestion}
                  style={[
                    styles.navButton,
                    currentQuestionIndex === questions.length - 1 && styles.navButtonDisabled,
                  ]}
                  disabled={currentQuestionIndex === questions.length - 1}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={[Colors.surface, Colors.surfaceLight]}
                    style={styles.navButtonGradient}
                  >
                    <Text style={styles.navButtonText}>{t.game.next}</Text>
                    <ChevronRight size={28} color={Colors.textPrimary} />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {!isHost && (
              <View style={styles.waitingHostContainer}>
                <Text style={styles.waitingHostText}>
                  {t.game.waitingForHost}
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
    paddingBottom: 8,
  },
  endButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeEmoji: {
    fontSize: 18,
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  gameContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 60,
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    minHeight: 400,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  cardGradient: {
    flex: 1,
    padding: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: 24,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.accent,
    marginBottom: 32,
    textAlign: 'center',
  },
  cardQuestion: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 38,
  },
  categoryBadge: {
    marginTop: 32,
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 40,
  },
  answerButton: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    minHeight: 120,
  },
  answerButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 20,
  },
  noButton: {
    opacity: 0.9,
  },
  yesButton: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  answerButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  yesButtonText: {
    color: Colors.textPrimary,
  },
  answeredContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  answeredText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  navigationRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 40,
  },
  navButton: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    minHeight: 80,
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  navButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderRadius: 20,
    borderColor: Colors.border,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  waitingHostContainer: {
    marginTop: 40,
    padding: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waitingHostText: {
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
  wouldYouRatherContainer: {
    width: '100%',
    gap: 24,
  },
  optionContainer: {
    alignItems: 'center',
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.accent,
    marginBottom: 12,
  },
  vsText: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.primary,
    textAlign: 'center',
  },
});
