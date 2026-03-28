import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Check } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { Button } from '@/components/Button';
import { useRoom } from '@/lib/useRoom';
import { DrinkingMode, GameMode } from '@/types/game';
import { DRINKING_MODE_INFO } from '@/constants/questions';
import { useLanguage } from '@/contexts/LanguageContext';



export default function ConfigScreen() {
  const router = useRouter();
  const { roomCode } = useLocalSearchParams<{ roomCode: string }>();
  const { updateGameConfig, startGame } = useRoom(roomCode);
  const { t } = useLanguage();
  
  const [selectedGameMode, setSelectedGameMode] = useState<GameMode>('drink-if');
  const [selectedDrinkingMode, setSelectedDrinkingMode] = useState<DrinkingMode>('sips');

  const GAME_MODES = [
    {
      id: 'drink-if' as GameMode,
      title: t.config.gameModes.drinkIf.title,
      description: t.config.gameModes.drinkIf.description,
      emoji: '🍺',
    },
    {
      id: 'custom-questions' as GameMode,
      title: t.config.gameModes.customQuestions.title,
      description: t.config.gameModes.customQuestions.description,
      emoji: '✍️',
    },
    {
      id: 'most-likely' as GameMode,
      title: t.config.gameModes.mostLikely.title,
      description: t.config.gameModes.mostLikely.description,
      emoji: '👥',
    },
    {
      id: 'never-have-i' as GameMode,
      title: t.config.gameModes.neverHaveI.title,
      description: t.config.gameModes.neverHaveI.description,
      emoji: '🤫',
    },
    {
      id: 'would-you-rather' as GameMode,
      title: t.config.gameModes.wouldYouRather.title,
      description: t.config.gameModes.wouldYouRather.description,
      emoji: '🤔',
    },
    {
      id: 'truth-or-dare' as GameMode,
      title: t.config.gameModes.truthOrDare.title,
      description: t.config.gameModes.truthOrDare.description,
      emoji: '🎭',
      disabled: true,
    },
  ];

  const handleStartGame = async () => {
    console.log('Starting game with config:', { selectedGameMode, selectedDrinkingMode });
    await updateGameConfig(selectedGameMode, selectedDrinkingMode);
    
    if (selectedGameMode === 'custom-questions') {
      router.replace(`/create-questions/${roomCode}` as any);
    } else {
      await startGame();
      router.replace(`/game/${roomCode}` as any);
    }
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
              <Text style={styles.title}>{t.config.title}</Text>
              <Text style={styles.subtitle}>
                {t.config.subtitle}
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t.config.gameMode}</Text>
              {GAME_MODES.map((mode) => (
                <TouchableOpacity
                  key={mode.id}
                  onPress={() => !mode.disabled && setSelectedGameMode(mode.id)}
                  disabled={mode.disabled}
                  style={[
                    styles.optionCard,
                    selectedGameMode === mode.id && styles.selectedCard,
                    mode.disabled && styles.disabledCard,
                  ]}
                >
                  <View style={styles.optionLeft}>
                    <Text style={styles.optionEmoji}>{mode.emoji}</Text>
                    <View style={styles.optionText}>
                      <Text style={styles.optionTitle}>{mode.title}</Text>
                      <Text style={styles.optionDescription}>
                        {mode.description}
                      </Text>
                      {mode.disabled && (
                        <Text style={styles.comingSoon}>{t.config.gameModes.comingSoon}</Text>
                      )}
                    </View>
                  </View>
                  {selectedGameMode === mode.id && (
                    <View style={styles.checkmark}>
                      <Check size={20} color={Colors.primary} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t.config.drinkingMode}</Text>
              {(Object.keys(DRINKING_MODE_INFO) as DrinkingMode[]).map((mode) => {
                const info = DRINKING_MODE_INFO[mode];
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setSelectedDrinkingMode(mode)}
                    style={[
                      styles.optionCard,
                      selectedDrinkingMode === mode && styles.selectedCard,
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      <Text style={styles.optionEmoji}>{info.emoji}</Text>
                      <View style={styles.optionText}>
                        <Text style={styles.optionTitle}>{info.label}</Text>
                        <Text style={styles.optionDescription}>
                          {info.description}
                        </Text>
                      </View>
                    </View>
                    {selectedDrinkingMode === mode && (
                      <View style={styles.checkmark}>
                        <Check size={20} color={Colors.primary} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Button
              title={t.config.startButton}
              onPress={handleStartGame}
              variant="primary"
              testID="start-game-button"
            />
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
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 1,
    marginBottom: 16,
  },
  optionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  selectedCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  disabledCard: {
    opacity: 0.5,
  },
  optionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  optionEmoji: {
    fontSize: 32,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  comingSoon: {
    fontSize: 12,
    color: Colors.accent,
    marginTop: 4,
    fontWeight: '600',
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
});
