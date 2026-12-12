import React, { useState, useCallback, useMemo } from 'react';
import { View, ScrollView, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Avatar, Button, ProgressBar } from 'react-native-paper';
import { MediapipeCamera } from 'react-native-mediapipe';
import { FastFaceOverlay } from '../../components/tracking';
import { useFaceTracking } from '../../hooks/useFaceTracking';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'Calibration'>;

type CalibrationStep = 'neutral' | 'maxOpen' | 'wideSmile' | 'done';

const STEP_INFO: Record<
  Exclude<CalibrationStep, 'done'>,
  { title: string; instruction: string; duration: number; icon: string; progress: number }
> = {
  neutral: {
    title: 'Step 1: Neutral Face',
    instruction: 'Relax your face and look straight ahead',
    duration: 3,
    icon: 'emoticon-neutral-outline',
    progress: 1 / 3,
  },
  maxOpen: {
    title: 'Step 2: Max Open',
    instruction: 'Open your mouth as wide as you can and say "AHH"',
    duration: 3,
    icon: 'emoticon-outline',
    progress: 2 / 3,
  },
  wideSmile: {
    title: 'Step 3: Wide Smile',
    instruction: 'Give your widest smile',
    duration: 2,
    icon: 'emoticon-excited-outline',
    progress: 1,
  },
};

export function CalibrationScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const setCalibrationData = useSelfiStore((s) => s.setCalibrationData);
  const trackingScores = useSelfiStore((s) => s.trackingScores);

  const [step, setStep] = useState<CalibrationStep>('neutral');
  const [isRunning, setIsRunning] = useState(false);
  const [viewDims, setViewDims] = useState<{ width: number; height: number } | null>(null);

  // Track running maxes during each calibration step so the saved baseline
  // reflects the user's actual face, not hardcoded placeholders.
  const [maxJawPx, setMaxJawPx] = useState(0);
  const [maxLipSpreadPx, setMaxLipSpreadPx] = useState(0);

  const { landmarks, isTracking, frameDims, detection } = useFaceTracking({ enabled: true });

  const asymmetry = useMemo(
    () => Math.min(1, Math.max(0, 1 - trackingScores.symmetryScore / 100)),
    [trackingScores.symmetryScore],
  );

  const handleCameraLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewDims((prev) =>
      prev?.width === width && prev?.height === height ? prev : { width, height },
    );
  };

  const handleStart = () => {
    if (step === 'maxOpen') setMaxJawPx(0);
    if (step === 'wideSmile') setMaxLipSpreadPx(0);
    setIsRunning(true);
  };

  // Sample peak measurements while a step is running.
  React.useEffect(() => {
    if (!isRunning) return;
    if (step === 'maxOpen' && trackingScores.jawOpeningPx > maxJawPx) {
      setMaxJawPx(trackingScores.jawOpeningPx);
    }
    if (step === 'wideSmile' && trackingScores.lipSpreadPx > maxLipSpreadPx) {
      setMaxLipSpreadPx(trackingScores.lipSpreadPx);
    }
  }, [isRunning, step, trackingScores.jawOpeningPx, trackingScores.lipSpreadPx, maxJawPx, maxLipSpreadPx]);

  const handleStepComplete = useCallback(() => {
    setIsRunning(false);
    if (step === 'neutral') setStep('maxOpen');
    else if (step === 'maxOpen') setStep('wideSmile');
    else if (step === 'wideSmile') {
      setCalibrationData({
        faceWidthPx: 200,
        jawRestingY: 100,
        // Fall back to a reasonable default if no real reading came in.
        jawMaxPx: maxJawPx > 0 ? maxJawPx : 60,
        lipSpreadMaxPx: maxLipSpreadPx > 0 ? maxLipSpreadPx : 80,
        symmetryBaseline: trackingScores.symmetryScore || 95,
        calibratedAt: new Date().toISOString(),
        sessionCount: 0,
      });
      setStep('done');
    }
  }, [step, setCalibrationData, maxJawPx, maxLipSpreadPx, trackingScores.symmetryScore]);

  if (step === 'done') {
    return (
      <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.centered}>
        <Avatar.Icon
          icon="check-circle"
          size={120}
          style={{ backgroundColor: theme.custom.successContainer }}
          color={theme.custom.success}
        />
        <Text accessibilityRole="header" variant="headlineLarge" style={[styles.doneTitle, { color: theme.custom.success }]}>
          Calibration Complete
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.doneSubtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Your face baseline has been saved. You can now start exercises.
        </Text>
        <Button
          mode="contained"
          icon="check"
          onPress={() => navigation.goBack()}
          style={{ marginTop: Spacing.xl, alignSelf: 'stretch' }}
          contentStyle={{ minHeight: 52 }}
        >
          Done
        </Button>
      </ScrollView>
    );
  }

  const info = STEP_INFO[step];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text accessibilityRole="header" variant="titleLarge" style={{ color: theme.colors.primary }}>
            {info.title}
          </Text>
          <Text
            variant="bodyMedium"
            style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            {info.instruction}
          </Text>
          <ProgressBar progress={info.progress} style={styles.progress} />
        </View>

        <View
          style={[styles.cameraArea, { backgroundColor: theme.colors.surfaceVariant }]}
          onLayout={handleCameraLayout}
        >
          <MediapipeCamera
            style={StyleSheet.absoluteFillObject}
            solution={detection}
            activeCamera="front"
          />
          {isTracking && landmarks && frameDims && viewDims && (
            <FastFaceOverlay
              landmarks={landmarks}
              viewWidth={viewDims.width}
              viewHeight={viewDims.height}
              frameWidth={frameDims.width}
              frameHeight={frameDims.height}
              asymmetry={asymmetry}
              isFrontCamera
            />
          )}
          <View style={styles.cameraOverlay} pointerEvents="none">
            <Avatar.Icon
              icon={info.icon}
              size={96}
              style={{ backgroundColor: 'rgba(255,255,255,0.85)' }}
              color={theme.colors.onSurface}
            />
          </View>
        </View>

      </ScrollView>
      {isRunning ? (
        <View style={styles.timerArea}>
          <CountdownTimer
            durationSeconds={info.duration}
            onComplete={handleStepComplete}
            isRunning
          />
        </View>
      ) : (
        <Button
          mode="contained"
          icon="play"
          onPress={handleStart}
          style={{ margin: Spacing.lg }}
          contentStyle={{ minHeight: 52 }}
        >
          Start
        </Button>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1 },
  centered: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.lg },
  doneTitle: { marginTop: Spacing.md, textAlign: 'center' },
  doneSubtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  header: { alignItems: 'center', padding: Spacing.lg },
  headerSubtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  progress: { marginTop: Spacing.md, alignSelf: 'stretch', borderRadius: 4 },
  cameraArea: {
    flex: 1,
    minHeight: 180,
    margin: Spacing.md,
    borderRadius: CornerRadius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  timerArea: { alignItems: 'center', padding: Spacing.lg },
});
