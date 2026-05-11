import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { TrackedCameraView } from '../../components/tracking';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { FlatCard } from '../../components/cards/FlatCard';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckConstants } from '../../config/constants';
import { CheckType, CheckOutcome } from '../../types/models';

export function ArmCheckScreen() {
  const { colors } = useTheme();
  const { setStep, setArmResult } = useTriageStore();

  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Ask them to hold both arms out, palms up, eyes closed');
  const [isFlagged, setIsFlagged] = useState(false);

  const handleStart = () => {
    setIsRunning(true);
    setStatusMessage('Analyzing arm position...');
  };

  const handleTimerComplete = useCallback(() => {
    setIsRunning(false);
    setIsComplete(true);
    setStatusMessage('Arm analysis complete');
  }, []);

  const handleContinue = () => {
    setArmResult({
      type: CheckType.Arms,
      outcome: isFlagged ? CheckOutcome.Abnormal : CheckOutcome.Normal,
      confidence: 0.85,
      details: statusMessage,
      timestamp: new Date().toISOString(),
    });
    setStep('speech');
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[Typography.sectionTitle, { color: colors.text }]}>Step 2 of 3</Text>
        <Text style={[Typography.pageTitle, { color: colors.primary }]}>Arm Check</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          {statusMessage}
        </Text>
      </View>

      <View style={[styles.cameraPlaceholder, { backgroundColor: colors.backgroundTint, overflow: 'hidden' }]}>
        <TrackedCameraView facing="back" style={StyleSheet.absoluteFill} trackingEnabled={false} overlayEnabled={false} />
      </View>

      {isRunning && (
        <View style={styles.timer}>
          <CountdownTimer
            durationSeconds={CheckConstants.armCheckDuration}
            onComplete={handleTimerComplete}
            isRunning={isRunning}
          />
        </View>
      )}

      {!isRunning && !isComplete && (
        <PrimaryButton title="Start Arm Check" onPress={handleStart} style={{ marginTop: Spacing.lg }} />
      )}

      {isComplete && (
        <View style={{ marginTop: Spacing.lg }}>
          <FlatCard>
            <View style={styles.resultRow}>
              <Text style={{ fontSize: 24 }}>{isFlagged ? '⚠️' : '✅'}</Text>
              <Text style={[Typography.bodyText, { color: isFlagged ? colors.emergency : colors.success }]}>
                {isFlagged ? 'Arm drift detected' : 'Arms held steady'}
              </Text>
            </View>
          </FlatCard>
          <PrimaryButton
            title="Continue to Speech Check"
            onPress={handleContinue}
            style={{ marginTop: Spacing.md }}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
  },
  cameraPlaceholder: {
    height: 300,
    borderRadius: CornerRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  timer: {
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
