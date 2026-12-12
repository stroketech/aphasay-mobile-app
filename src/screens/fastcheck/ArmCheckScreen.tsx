import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Card, Avatar, ProgressBar, Chip, List } from 'react-native-paper';
import { TrackedPoseCameraView, FastPoseOverlay } from '../../components/tracking';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { useFastArmCheck } from '../../hooks/fastcheck/useFastArmCheck';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckConstants } from '../../config/constants';
import { CheckOutcome } from '../../types/models';

export function ArmCheckScreen() {
  const theme = useAppTheme();
  const { setStep, setArmResult } = useTriageStore();
  const [readyAcknowledged, setReadyAcknowledged] = useState(false);

  const {
    isRunning,
    feedback,
    progress,
    result,
    poseFrame,
    liveDrift,
    onPose,
    start,
    stop,
    reset,
  } = useFastArmCheck({ durationMs: CheckConstants.armCheckDuration * 1000 });

  useEffect(() => {
    if (result) setArmResult(result);
  }, [result, setArmResult]);

  const handleContinue = () => {
    if (result) setArmResult(result);
    setStep('speech');
  };

  const headerStatus = (() => {
    if (!isRunning && !result) return 'Hold both arms straight out, palms up.';
    if (feedback === 'calibrating') return 'Calibrating — hold still.';
    if (feedback === 'tracking') return 'Tracking your arms. Hold steady.';
    if (feedback === 'searching') return "I can't see both wrists. Step back so the camera sees your head and both arms.";
    return 'Analyzing arm position…';
  })();

  const showResult = !!result && !isRunning;

  // Prop-the-phone instructions card — shown until the user taps "I'm ready".
  if (!readyAcknowledged && !isRunning && !result) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
            Step 2 of 3
          </Text>
          <Text accessibilityRole="header" variant="headlineMedium" style={{ color: theme.colors.primary }}>
            Arm Check
          </Text>
        </View>

        <Card mode="contained" style={{ marginTop: Spacing.lg }}>
          <Card.Title
            title="Set up your phone"
            subtitle="You'll need both arms free, so prop the phone up."
            left={(props) => <Avatar.Icon {...props} icon="cellphone-arrow-down" />}
          />
          <List.Item
            title="Prop your phone against something steady"
            description="A wall, book, or stand at about chest height."
            left={(props) => <List.Icon {...props} icon="numeric-1-circle-outline" />}
          />
          <List.Item
            title="Step back about an arm's length"
            description="The camera should see your head and both arms."
            left={(props) => <List.Icon {...props} icon="numeric-2-circle-outline" />}
          />
          <List.Item
            title="Raise both arms out, palms up"
            description={`Hold for ${CheckConstants.armCheckDuration} seconds when you tap start.`}
            left={(props) => <List.Icon {...props} icon="numeric-3-circle-outline" />}
          />
        </Card>

        <Button
          mode="contained"
          icon="check"
          onPress={() => setReadyAcknowledged(true)}
          style={{ marginTop: Spacing.lg }}
          contentStyle={{ minHeight: 52 }}
        >
          I'm ready
        </Button>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          Step 2 of 3
        </Text>
        <Text accessibilityRole="header" variant="headlineMedium" style={{ color: theme.colors.primary }}>
          Arm Check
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

      <View style={[styles.cameraArea, { backgroundColor: theme.colors.surfaceVariant }]}>
        <TrackedPoseCameraView
          style={StyleSheet.absoluteFill}
          trackingEnabled
          onPose={onPose}
        />
        {poseFrame && (
          <FastPoseOverlay
            landmarks={poseFrame.rawLandmarks}
            toViewPixel={poseFrame.toViewPixel}
            driftSignal={liveDrift}
          />
        )}
        <View style={styles.cameraChipRow}>
          <Chip
            compact
            icon={
              feedback === 'tracking'
                ? 'human-handsup'
                : feedback === 'calibrating'
                ? 'progress-clock'
                : 'magnify'
            }
            style={{
              backgroundColor:
                feedback === 'tracking'
                  ? theme.custom.successContainer
                  : feedback === 'calibrating'
                  ? theme.colors.tertiaryContainer
                  : theme.custom.warningContainer,
            }}
            textStyle={{
              color:
                feedback === 'tracking'
                  ? theme.custom.onSuccessContainer
                  : feedback === 'calibrating'
                  ? theme.colors.onTertiaryContainer
                  : theme.custom.onWarningContainer,
            }}
          >
            {feedback === 'tracking'
              ? 'Both arms visible'
              : feedback === 'calibrating'
              ? 'Calibrating…'
              : 'Reframe your arms'}
          </Chip>
        </View>
      </View>

      {isRunning && (
        <View style={styles.timer}>
          <CountdownTimer
            durationSeconds={CheckConstants.armCheckDuration}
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
          Start Arm Check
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
                    ? 'Arm drift detected'
                    : result.outcome === CheckOutcome.Normal
                    ? 'Arms held steady'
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
            icon="arrow-right"
            onPress={handleContinue}
            contentStyle={{ minHeight: 52 }}
          >
            Continue to Speech Check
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
    height: 360,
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
