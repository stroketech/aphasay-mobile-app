import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  Button,
  Card,
  Avatar,
  ProgressBar,
  ActivityIndicator,
} from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { Waveform } from '../../components/feedback/Waveform';
import { useFastSpeechCheck } from '../../hooks/fastcheck/useFastSpeechCheck';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckConstants } from '../../config/constants';
import { CheckOutcome } from '../../types/models';

export function SpeechCheckScreen() {
  const theme = useAppTheme();
  const { setSpeechResult, completeSession } = useTriageStore();

  const {
    phase,
    progress,
    levels,
    transcript,
    similarity,
    result,
    start,
    stop,
    reset,
  } = useFastSpeechCheck({
    durationMs: CheckConstants.speechCheckDuration * 1000,
    targetPhrase: CheckConstants.targetPhrase,
  });

  useEffect(() => {
    if (result) setSpeechResult(result);
  }, [result, setSpeechResult]);

  const handleViewResults = () => {
    if (result) setSpeechResult(result);
    completeSession();
  };

  const headerStatus = (() => {
    if (phase === 'idle') return 'Read the phrase below clearly and at a steady pace.';
    if (phase === 'recording') return 'Listening — speak now.';
    if (phase === 'processing') return 'Transcribing your speech…';
    return 'Speech analysis complete.';
  })();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          Step 3 of 3
        </Text>
        <Text accessibilityRole="header" variant="headlineMedium" style={{ color: theme.colors.primary }}>
          Speech Check
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          {headerStatus}
        </Text>
      </View>

      <ProgressBar
        progress={phase === 'recording' ? progress : phase === 'done' ? 1 : 0.05}
        style={styles.progress}
      />

      <Card mode="contained" style={{ marginTop: Spacing.lg }}>
        <Card.Content>
          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
            Say this phrase
          </Text>
          <Text
            accessibilityRole="header" variant="headlineSmall"
            style={{ textAlign: 'center', fontStyle: 'italic', marginTop: Spacing.xs }}
          >
            “{CheckConstants.targetPhrase}”
          </Text>
        </Card.Content>
      </Card>

      {phase === 'recording' && (
        <View style={styles.listening}>
          <Avatar.Icon
            icon="microphone"
            size={72}
            style={{ backgroundColor: theme.colors.errorContainer }}
            color={theme.colors.error}
          />
          <Waveform levels={levels} height={64} />
          <CountdownTimer
            durationSeconds={CheckConstants.speechCheckDuration}
            onComplete={() => {
              void stop();
            }}
            isRunning={phase === 'recording'}
          />
          <Button
            mode="outlined"
            icon="stop"
            onPress={() => {
              void stop();
            }}
            style={{ marginTop: Spacing.sm }}
          >
            Stop now
          </Button>
        </View>
      )}

      {phase === 'processing' && (
        <View style={styles.processing}>
          <ActivityIndicator size="large" />
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Transcribing…
          </Text>
        </View>
      )}

      {phase === 'idle' && (
        <Button
          mode="contained"
          icon="microphone"
          onPress={() => {
            void start();
          }}
          style={{ marginTop: Spacing.lg }}
          contentStyle={{ minHeight: 52 }}
        >
          Start Speech Check
        </Button>
      )}

      {phase === 'done' && result && (
        <View style={{ marginTop: Spacing.lg, gap: Spacing.md }}>
          {transcript ? (
            <Card mode="contained">
              <Card.Content>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  Heard
                </Text>
                <Text variant="bodyLarge" style={{ marginTop: 4 }}>
                  {transcript || '(silence)'}
                </Text>
                {similarity !== null && (
                  <View style={{ marginTop: Spacing.sm, gap: Spacing.xs }}>
                    <Text
                      variant="labelSmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      Similarity to target {(similarity * 100).toFixed(0)}%
                    </Text>
                    <ProgressBar
                      progress={similarity}
                      color={
                        similarity >= CheckConstants.speechSimilarityThreshold
                          ? theme.custom.success
                          : theme.colors.error
                      }
                      style={styles.simBar}
                    />
                  </View>
                )}
              </Card.Content>
            </Card>
          ) : null}

          <Card
            mode="contained"
            style={{
              backgroundColor:
                result.outcome === CheckOutcome.Abnormal
                  ? theme.colors.errorContainer
                  : result.outcome === CheckOutcome.Normal
                  ? theme.custom.successContainer
                  : theme.colors.surfaceVariant,
            }}
          >
            <Card.Content style={styles.resultRow}>
              <Avatar.Icon
                icon={
                  result.outcome === CheckOutcome.Abnormal
                    ? 'alert'
                    : result.outcome === CheckOutcome.Normal
                    ? 'check-circle'
                    : 'help-circle-outline'
                }
                size={40}
                style={{
                  backgroundColor:
                    result.outcome === CheckOutcome.Abnormal
                      ? theme.colors.error
                      : result.outcome === CheckOutcome.Normal
                      ? theme.custom.success
                      : theme.colors.outline,
                }}
                color={
                  result.outcome === CheckOutcome.Abnormal
                    ? theme.colors.onError
                    : result.outcome === CheckOutcome.Normal
                    ? theme.custom.onSuccess
                    : theme.colors.surface
                }
              />
              <View style={{ flex: 1 }}>
                <Text
                  variant="titleMedium"
                  style={{
                    color:
                      result.outcome === CheckOutcome.Abnormal
                        ? theme.colors.onErrorContainer
                        : result.outcome === CheckOutcome.Normal
                        ? theme.custom.onSuccessContainer
                        : theme.colors.onSurfaceVariant,
                  }}
                >
                  {result.outcome === CheckOutcome.Abnormal
                    ? 'Speech difficulty observed'
                    : result.outcome === CheckOutcome.Normal
                    ? 'Speech clear'
                    : 'Inconclusive'}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {result.details}
                </Text>
              </View>
            </Card.Content>
          </Card>

          {result.outcome === CheckOutcome.Inconclusive ? (
            <Button mode="outlined" icon="refresh" onPress={reset} contentStyle={{ minHeight: 52 }}>
              Try again
            </Button>
          ) : null}

          <Button
            mode="contained"
            icon="clipboard-check"
            onPress={handleViewResults}
            contentStyle={{ minHeight: 52 }}
          >
            View Results
          </Button>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, flexGrow: 1 },
  header: { alignItems: 'center' },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  progress: { marginTop: Spacing.md, borderRadius: 4 },
  listening: { alignItems: 'center', marginTop: Spacing.xl, gap: Spacing.md },
  processing: { alignItems: 'center', marginTop: Spacing.xl, gap: Spacing.md },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  simBar: { height: 8, borderRadius: 4 },
});
