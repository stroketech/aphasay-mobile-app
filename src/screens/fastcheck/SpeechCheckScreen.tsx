import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { FlatCard } from '../../components/cards/FlatCard';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckConstants } from '../../config/constants';
import { CheckType, CheckOutcome } from '../../types/models';

export function SpeechCheckScreen() {
  const { colors } = useTheme();
  const { setStep, setSpeechResult, completeSession } = useTriageStore();

  const [isListening, setIsListening] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [isFlagged, setIsFlagged] = useState(false);
  const [confidence, setConfidence] = useState(0);

  const handleStart = () => {
    setIsListening(true);
    // In production, start on-device speech recognition here
  };

  const handleTimerComplete = useCallback(() => {
    setIsListening(false);
    setIsComplete(true);
    // Stop speech recognition and finalize
  }, []);

  const handleViewResults = () => {
    setSpeechResult({
      type: CheckType.Speech,
      outcome: isFlagged ? CheckOutcome.Abnormal : CheckOutcome.Normal,
      confidence,
      details: transcription || 'No speech detected',
      timestamp: new Date().toISOString(),
    });
    completeSession();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[Typography.sectionTitle, { color: colors.text }]}>Step 3 of 3</Text>
        <Text style={[Typography.pageTitle, { color: colors.primary }]}>Speech Check</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          Ask them to repeat the phrase below
        </Text>
      </View>

      <FlatCard style={{ marginTop: Spacing.lg }}>
        <Text style={[Typography.largeBody, { color: colors.text, textAlign: 'center', fontStyle: 'italic' }]}>
          "{CheckConstants.targetPhrase}"
        </Text>
      </FlatCard>

      {isListening && (
        <View style={styles.listening}>
          <Text style={{ fontSize: 48 }}>🎤</Text>
          <CountdownTimer
            durationSeconds={CheckConstants.speechCheckDuration}
            onComplete={handleTimerComplete}
            isRunning={isListening}
          />
        </View>
      )}

      {transcription.length > 0 && (
        <FlatCard style={{ marginTop: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Heard:</Text>
          <Text style={[Typography.bodyText, { color: colors.text, marginTop: 4 }]}>
            {transcription}
          </Text>
        </FlatCard>
      )}

      {!isListening && !isComplete && (
        <PrimaryButton title="Start Speech Check" onPress={handleStart} style={{ marginTop: Spacing.lg }} />
      )}

      {isComplete && (
        <View style={{ marginTop: Spacing.lg }}>
          <FlatCard>
            <View style={styles.resultRow}>
              <Text style={{ fontSize: 24 }}>{isFlagged ? '⚠️' : '✅'}</Text>
              <Text style={[Typography.bodyText, { color: isFlagged ? colors.emergency : colors.success }]}>
                {isFlagged ? 'Speech difficulty observed' : 'Speech clear'}
              </Text>
            </View>
          </FlatCard>
          <PrimaryButton
            title="View Results"
            onPress={handleViewResults}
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
  listening: {
    alignItems: 'center',
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
