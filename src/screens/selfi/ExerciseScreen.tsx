import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrackedCameraView } from '../../components/tracking';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'Exercise'>;

export function ExerciseScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { exerciseType } = route.params;
  const { trackingScores, addRepData } = useSelfiStore();

  const [isActive, setIsActive] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);

  const handleStart = () => {
    setIsActive(true);
    // In production: start camera + MediaPipe face tracking
  };

  const handleRep = () => {
    const score = 75 + Math.random() * 25; // Placeholder score
    setCurrentScore(score);
    setRepCount((c) => c + 1);
    addRepData({
      repIndex: repCount,
      jawOpeningPx: score,
      lipSpreadPx: score * 0.9,
      symmetryScore: score * 0.8,
      soundMatchConfidence: score * 0.7,
      audioOnsetMs: 0,
      jawMotionOnsetMs: 0,
      rmsDb: -20,
      timestamp: new Date().toISOString(),
    });
  };

  const handleFinish = () => {
    navigation.navigate('SessionSummary', {
      sessionId: 'session-' + Date.now(),
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[Typography.sectionTitle, { color: colors.primary }]}>
          Exercise: {exerciseType}
        </Text>
      </View>

      {/* Camera area with tracking overlay */}
      <View style={[styles.cameraArea, { backgroundColor: colors.backgroundTint, overflow: 'hidden' }]}>
        <TrackedCameraView facing="front" style={StyleSheet.absoluteFill} trackingEnabled={isActive} overlayEnabled={isActive} />

        {/* Score overlay */}
        {isActive && (
          <View style={[styles.scoreOverlay, { backgroundColor: colors.primary + '40' }]}>
            <Text style={[Typography.largeTitle, { color: '#FFFFFF' }]}>
              {Math.round(currentScore)}
            </Text>
            <Text style={[Typography.caption, { color: '#FFFFFF' }]}>Score</Text>
          </View>
        )}
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <ElevatedCard style={styles.stat}>
          <Text style={[Typography.largeTitle, { color: colors.text }]}>{repCount}</Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Reps</Text>
        </ElevatedCard>
        <ElevatedCard style={styles.stat}>
          <Text style={[Typography.largeTitle, { color: colors.text }]}>
            {Math.round(trackingScores?.symmetryScore ?? 0)}
          </Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Symmetry</Text>
        </ElevatedCard>
        <ElevatedCard style={styles.stat}>
          <Text style={[Typography.largeTitle, { color: colors.text }]}>
            {Math.round(currentScore)}
          </Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Last Score</Text>
        </ElevatedCard>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {!isActive ? (
          <PrimaryButton title="Start Exercise" onPress={handleStart} />
        ) : (
          <>
            <PrimaryButton title="Log Rep" onPress={handleRep} />
            <SecondaryButton title="Finish" onPress={handleFinish} style={{ marginTop: Spacing.sm }} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', padding: Spacing.md },
  cameraArea: { flex: 1, margin: Spacing.md, borderRadius: CornerRadius.lg, alignItems: 'center', justifyContent: 'center' },
  scoreOverlay: { position: 'absolute', top: Spacing.md, right: Spacing.md, borderRadius: CornerRadius.md, padding: Spacing.sm, alignItems: 'center' },
  statsBar: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.md },
  stat: { flex: 1, alignItems: 'center' },
  actions: { padding: Spacing.md, paddingBottom: Spacing.lg },
});
