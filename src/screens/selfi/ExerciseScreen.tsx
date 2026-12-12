import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Card, Button, Surface, ProgressBar } from 'react-native-paper';
import { MediapipeCamera } from 'react-native-mediapipe';
import { FastFaceOverlay } from '../../components/tracking';
import { useFaceTracking } from '../../hooks/useFaceTracking';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { useSelfiStore } from '../../stores/useSelfiStore';
import {
  useSpeechRepDetector,
  type SpeechRepEvent,
} from '../../hooks/selfi/useSpeechRepDetector';
import {
  useVisualRepDetector,
  type VisualRepEvent,
} from '../../hooks/selfi/useVisualRepDetector';
import { SelfiStackParamList } from '../../types/navigation';
import { computeShapeScore, findExercise } from './exerciseCatalogue';

type Props = NativeStackScreenProps<SelfiStackParamList, 'Exercise'>;

export function ExerciseScreen({ navigation, route }: Props) {
  const theme = useAppTheme();
  const { exerciseType } = route.params;
  const spec = useMemo(() => findExercise(exerciseType), [exerciseType]);

  const trackingScores = useSelfiStore((s) => s.trackingScores);
  const addRepData = useSelfiStore((s) => s.addRepData);

  const [isActive, setIsActive] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const repCountRef = useRef(0);
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(null);
  const [viewDims, setViewDims] = useState<{ width: number; height: number } | null>(null);

  // Face landmark detection (always runs while screen is mounted — drives both
  // the overlay and the trackingScores store, which the rep detectors read).
  const { landmarks, isTracking, frameDims, blendshapes, detection } = useFaceTracking({
    enabled: isActive,
  });

  // Smile signal from MediaPipe's pre-trained blendshapes. Taking MIN of
  // left/right ensures both sides are smiling (rejects smirks). This is
  // calibration-free — the model outputs absolute 0..1 confidence.
  const smileSignal = useMemo(() => {
    const left = blendshapes.mouthSmileLeft ?? 0;
    const right = blendshapes.mouthSmileRight ?? 0;
    return Math.min(left, right);
  }, [blendshapes]);

  // Live shape match from MediaPipe blendshapes (model-trained, calibration-free).
  // For AH: jawOpen. For EE: mouthSmileLeft+Right. For OO: mouthFunnel+Pucker.
  // For Smile: mouthSmile blendshapes.
  const liveAccuracy = useMemo(
    () => computeShapeScore(spec, blendshapes),
    [spec, blendshapes],
  );

  // Asymmetry signal feeds the overlay color: 0 = green/symmetric, 1 = red.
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

  const logRep = useCallback(
    (accuracy: number, onsetMs: number, audioLevel?: number) => {
      const next = repCountRef.current + 1;
      repCountRef.current = next;
      setLastAccuracy(accuracy);
      setRepCount(next);
      addRepData({
        repIndex: next - 1,
        jawOpeningPx: trackingScores.jawOpeningPx,
        lipSpreadPx: trackingScores.lipSpreadPx,
        symmetryScore: trackingScores.symmetryScore,
        soundMatchConfidence: accuracy,
        audioOnsetMs: onsetMs,
        jawMotionOnsetMs: trackingScores.jawMotionOnsetMs,
        rmsDb: audioLevel != null ? -60 + audioLevel * 60 : -60,
        timestamp: new Date().toISOString(),
      });
    },
    [trackingScores, addRepData],
  );

  // ── Audio rep detector ──────────────────────────────────────────────────
  // Sound triggers the rep; the model-trained mouth-shape score at that
  // moment is what gets logged as the accuracy. So a clean "ah" with jaw
  // truly dropped scores near 100%, while a half-hearted murmur scores low.
  const handleSpeechRep = useCallback(
    (event: SpeechRepEvent) => {
      const shape = computeShapeScore(spec, blendshapes);
      const audioBoost = Math.min(0.1, event.peakLevel * 0.15);
      const accuracy = Math.min(1, Math.max(0, shape + audioBoost));
      logRep(accuracy, event.onsetMs, event.averageLevel);
    },
    [spec, blendshapes, logRep],
  );

  const speech = useSpeechRepDetector({
    enabled: isActive && spec.mode === 'audio',
    onRep: handleSpeechRep,
  });

  // ── Visual rep detector (smile) ─────────────────────────────────────────
  const handleVisualRep = useCallback(
    (event: VisualRepEvent) => {
      const sym = Math.min(1, Math.max(0, trackingScores.symmetryScore / 100));
      const accuracy = Math.min(1, event.peakAccuracy * 0.6 + sym * 0.4);
      logRep(accuracy, event.onsetMs);
    },
    [logRep, trackingScores.symmetryScore],
  );

  const visual = useVisualRepDetector({
    enabled: isActive && spec.mode === 'visual',
    signal: smileSignal,
    onRep: handleVisualRep,
  });

  const handleStart = () => setIsActive(true);
  const handleFinish = () => {
    setIsActive(false);
    navigation.navigate('SessionSummary', { sessionId: 'session-' + Date.now() });
  };

  const inProgress = spec.mode === 'audio' ? speech.isSpeaking : visual.isHolding;

  const statusLabel = (() => {
    if (!isActive) {
      return spec.mode === 'audio'
        ? `Tap start, then ${spec.prompt.toLowerCase()} each rep.`
        : `Tap start, then ${spec.prompt.toLowerCase()} and hold.`;
    }
    if (spec.mode === 'audio' && !speech.isListening) return 'Setting up microphone…';
    if (inProgress)
      return spec.mode === 'audio' ? 'Heard it — counting.' : 'Holding — keep it steady.';
    return spec.mode === 'audio'
      ? 'Listening — make a sound each rep.'
      : 'Make the pose and hold it.';
  })();

  // For the smile exercise the bar = MediaPipe's own smile-confidence
  // (min of left/right blendshapes). No baseline, no extra math — the model
  // outputs an absolute 0..1 score. A neutral face → ~0; real smile → 0.4+.
  const smileMeter = visual.liveActivation;

  const displayScore =
    spec.mode === 'visual'
      ? Math.round(smileMeter * 100)
      : Math.round(liveAccuracy * 100);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text accessibilityRole="header" variant="titleLarge" style={{ color: theme.colors.primary }}>
            {spec.label}
          </Text>
          <View style={styles.promptRow}>
            <Text variant="titleMedium"
              style={{ color: theme.colors.onPrimaryContainer, backgroundColor: theme.colors.primaryContainer,
                fontWeight: '600', textAlign: 'center', padding: Spacing.sm, borderRadius: CornerRadius.sm }}
            >
              {spec.prompt}
            </Text>
          </View>
          <Text
            variant="bodyMedium"
            style={{
              color: theme.colors.onSurfaceVariant,
              marginTop: Spacing.xs,
              textAlign: 'center',
            }}
          >
            {isActive ? statusLabel : spec.cue}
          </Text>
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
          {isActive && isTracking && landmarks && frameDims && viewDims && (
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
          {isActive && (
            <Surface
              elevation={3}
              style={[
                styles.scoreOverlay,
                {
                  backgroundColor: inProgress
                    ? theme.custom.success
                    : theme.colors.primary,
                },
              ]}
            >
              <Text variant="displaySmall" style={{ color: theme.colors.onPrimary }}>
                {displayScore}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onPrimary }}>
                {spec.mode === 'audio'
                  ? inProgress
                    ? 'Heard'
                    : 'Shape'
                  : inProgress
                  ? 'Holding'
                  : 'Smile'}
              </Text>
            </Surface>
          )}
          {/* Audio exercises show mic level. Visual exercises show symmetry. */}
          {isActive && spec.mode === 'audio' && (
            <View style={styles.levelBar}>
              <ProgressBar
                progress={speech.currentLevel}
                color={inProgress ? theme.custom.success : theme.colors.primary}
                style={styles.levelBarTrack}
              />
              <View
                style={[
                  styles.thresholdMarker,
                  { left: '50%', backgroundColor: theme.colors.onSurface },
                ]}
              />
            </View>
          )}
          {isActive && spec.mode === 'visual' && (
            <View style={styles.levelBar}>
              <ProgressBar
                progress={smileMeter}
                color={inProgress ? theme.custom.success : theme.colors.primary}
                style={styles.levelBarTrack}
              />
              {/* Engage at 35% — the engageThreshold of useVisualRepDetector. */}
              <View
                style={[
                  styles.thresholdMarker,
                  { left: '35%', backgroundColor: theme.colors.onSurface },
                ]}
              />
            </View>
          )}
        </View>

        <View style={styles.statsBar}>
          <Card mode="elevated" style={styles.stat}>
            <Card.Content style={styles.statContent}>
              <Text variant="displaySmall">{repCount}</Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Repetitions
              </Text>
            </Card.Content>
          </Card>
          <Card mode="elevated" style={styles.stat}>
            <Card.Content style={styles.statContent}>
              <Text variant="displaySmall">
                {lastAccuracy != null ? `${Math.round(lastAccuracy * 100)}%` : '—'}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Accuracy
              </Text>
            </Card.Content>
          </Card>
          <Card mode="elevated" style={styles.stat}>
            <Card.Content style={styles.statContent}>
              <Text variant="displaySmall">
                {Math.round(trackingScores?.symmetryScore ?? 0)}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Symmetry
              </Text>
            </Card.Content>
          </Card>
        </View>

      </ScrollView>
      <View style={styles.actions}>
        {!isActive ? (
          <Button
            mode="contained"
            icon={spec.mode === 'audio' ? 'microphone' : 'play'}
            onPress={handleStart}
            contentStyle={{ minHeight: 52 }}
          >
            Start Exercise
          </Button>
        ) : (
          <Button
            mode="outlined"
            icon="check"
            onPress={handleFinish}
            contentStyle={{ minHeight: 52 }}
          >
            Finish
          </Button>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1 },
  header: { alignItems: 'center', padding: Spacing.md },
  promptRow: { marginTop: Spacing.sm },
  cameraArea: {
    flex: 1,
    minHeight: 180,
    margin: Spacing.md,
    borderRadius: CornerRadius.lg,
    overflow: 'hidden',
  },
  scoreOverlay: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    borderRadius: CornerRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  levelBar: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.md,
  },
  levelBarTrack: {
    height: 6,
    borderRadius: 3,
  },
  thresholdMarker: {
    position: 'absolute',
    top: -2,
    width: 2,
    height: 10,
    opacity: 0.7,
  },
  statsBar: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.md },
  stat: { flexGrow: 1, flexBasis: 112 },
  statContent: { alignItems: 'center', paddingVertical: Spacing.sm },
  actions: { padding: Spacing.md, paddingBottom: Spacing.lg },
});
