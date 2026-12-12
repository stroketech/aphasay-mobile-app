import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, type LayoutChangeEvent } from 'react-native';
import { Text, Button, Card, Avatar, ProgressBar, Chip } from 'react-native-paper';
import { MediapipeCamera } from 'react-native-mediapipe';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { useFastFaceCheck } from '../../hooks/fastcheck/useFastFaceCheck';
import { FastFaceOverlay } from '../../components/tracking';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckConstants } from '../../config/constants';
import { CheckOutcome } from '../../types/models';

export function FaceCheckScreen() {
  const theme = useAppTheme();
  const { setStep, setFaceResult } = useTriageStore();
  const [viewDims, setViewDims] = useState<{ width: number; height: number } | null>(null);

  const {
    detection,
    isRunning,
    feedback,
    progress,
    landmarks,
    frameDims,
    liveAsymmetry,
    result,
    start,
    stop,
    reset,
  } = useFastFaceCheck({ durationMs: CheckConstants.faceCheckDuration * 1000 });

  useEffect(() => {
    if (result) setFaceResult(result);
  }, [result, setFaceResult]);

  const handleContinue = () => {
    if (result) setFaceResult(result);
    setStep('arm');
  };

  const handleCameraLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewDims((prev) =>
      prev?.width === width && prev?.height === height ? prev : { width, height },
    );
  };

  const headerStatus = (() => {
    if (!isRunning && !result) {
      if (feedback === 'tracking') return 'Got you. Tap start when ready and smile.';
      return 'Sit so the camera sees your whole face, then tap start.';
    }
    if (isRunning) {
      if (feedback === 'searching') return "I can't see your face — face the camera squarely.";
      if (feedback === 'tracking') return 'Smile naturally and hold steady.';
      return 'Analyzing face symmetry…';
    }
    return 'Done.';
  })();

  const showResult = !!result && !isRunning;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          Step 1 of 3
        </Text>
        <Text accessibilityRole="header" variant="headlineMedium" style={{ color: theme.colors.primary }}>
          Face Check
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          {headerStatus}
        </Text>
      </View>

      <ProgressBar
        progress={isRunning ? progress : showResult ? 1 : 0.05}
        style={styles.progress}
      />

      <View
        style={[styles.cameraArea, { backgroundColor: theme.colors.surfaceVariant }]}
        onLayout={handleCameraLayout}
      >
        <MediapipeCamera
          style={StyleSheet.absoluteFillObject}
          solution={detection}
          activeCamera="front"
        />
        {landmarks && frameDims && viewDims && (
          <FastFaceOverlay
            landmarks={landmarks}
            viewWidth={viewDims.width}
            viewHeight={viewDims.height}
            frameWidth={frameDims.width}
            frameHeight={frameDims.height}
            asymmetry={liveAsymmetry}
            isFrontCamera
          />
        )}
        <View style={styles.cameraChipRow}>
          <Chip
            compact
            icon={feedback === 'tracking' ? 'face-recognition' : 'magnify'}
            style={{
              backgroundColor:
                feedback === 'tracking'
                  ? theme.custom.successContainer
                  : theme.custom.warningContainer,
            }}
            textStyle={{
              color:
                feedback === 'tracking'
                  ? theme.custom.onSuccessContainer
                  : theme.custom.onWarningContainer,
            }}
          >
            {feedback === 'tracking' ? 'Face detected' : 'Looking for face…'}
          </Chip>
        </View>
      </View>

      {isRunning && (
        <View style={styles.timer}>
          <CountdownTimer
            durationSeconds={CheckConstants.faceCheckDuration}
            onComplete={stop}
            isRunning={isRunning}
          />
        </View>
      )}

      {!isRunning && !showResult && (
        <Button
          mode="contained"
          icon="play"
          onPress={start}
          style={{ marginTop: Spacing.lg }}
          contentStyle={{ minHeight: 52 }}
        >
          Start Face Check
        </Button>
      )}

      {showResult && (
        <View style={{ marginTop: Spacing.lg, gap: Spacing.md }}>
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
                    ? 'Possible droop detected'
                    : result.outcome === CheckOutcome.Normal
                    ? 'Face appears symmetric'
                    : 'Inconclusive'}
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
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
            icon="arrow-right"
            onPress={handleContinue}
            contentStyle={{ minHeight: 52 }}
          >
            Continue to Arm Check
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
  cameraArea: {
    height: 380,
    borderRadius: CornerRadius.lg,
    overflow: 'hidden',
    marginTop: Spacing.lg,
  },
  cameraChipRow: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
  },
  timer: { alignItems: 'center', marginTop: Spacing.lg },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
