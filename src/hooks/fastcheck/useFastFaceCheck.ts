import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useFaceLandmarkDetection,
  RunningMode,
  type FaceLandmarkDetectionResultBundle,
  type DetectionError,
  type Dims,
  type MediaPipeSolution,
} from 'react-native-mediapipe';
import {
  createLandmarkFilters,
  filterLandmarks,
  Point2D,
} from '../../services/vision/oneEuroFilter';
import { computeFaceAsymmetry } from '../../services/vision/symmetryCalculator';
import { TRACKING_THRESHOLDS } from '../../services/vision/landmarkConstants';
import { CheckType, CheckOutcome, CheckResult } from '../../types/models';

const FACE_LANDMARKER_MODEL = 'face_landmarker.task';
const TARGET_FPS = 15;
const MIN_VALID_SAMPLES = 30; // ~2s at 15fps

export type FaceFeedback = 'idle' | 'searching' | 'tracking';

interface UseFastFaceCheckOptions {
  durationMs: number;
}

interface FastFaceCheckState {
  /** MediaPipeSolution to feed into MediapipeCamera. */
  detection: MediaPipeSolution;
  /** True while the timed test is running. */
  isRunning: boolean;
  /** Live tracking state for UI hints. */
  feedback: FaceFeedback;
  /** 0..1 progress through the timed window. */
  progress: number;
  /** Most recent filtered face landmarks (478 points) for overlay rendering. */
  landmarks: Point2D[] | null;
  /** Camera frame sensor dims, needed to map landmarks into the view. */
  frameDims: { width: number; height: number } | null;
  /** Live asymmetry score 0..1 — used for an at-a-glance UI indicator. */
  liveAsymmetry: number;
  /** Final result, set after stop() (manual or auto). */
  result: CheckResult | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

/**
 * Drives the real face droop check. Wires MediaPipe face mesh, accumulates
 * asymmetry samples while running, then aggregates into a CheckResult.
 */
export function useFastFaceCheck(options: UseFastFaceCheckOptions): FastFaceCheckState {
  const { durationMs } = options;

  const filtersRef = useRef(createLandmarkFilters(478));
  const samplesRef = useRef<
    { asymmetryScore: number; mouthAsymmetry: number; eyeAsymmetry: number }[]
  >([]);
  const startedAtRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState<FaceFeedback>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [landmarks, setLandmarks] = useState<Point2D[] | null>(null);
  const [frameDims, setFrameDims] = useState<{ width: number; height: number } | null>(null);
  const [liveAsymmetry, setLiveAsymmetry] = useState(0);

  const stop = useCallback(() => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setIsRunning(false);
    setFeedback('idle');

    const samples = samplesRef.current;
    const expected = Math.max(1, Math.floor((durationMs / 1000) * TARGET_FPS));

    if (samples.length < MIN_VALID_SAMPLES) {
      setResult({
        type: CheckType.Face,
        outcome: CheckOutcome.Inconclusive,
        confidence: samples.length / expected,
        details:
          samples.length === 0
            ? 'No face detected. Face the camera squarely and try again.'
            : 'Not enough stable readings. Hold steady in good lighting and try again.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // 90th-percentile asymmetry — robust to single bad frames but catches sustained droop.
    const asymP90 = percentile(samples.map((s) => s.asymmetryScore), 90);
    const mouthP90 = percentile(samples.map((s) => s.mouthAsymmetry), 90);
    const eyeP90 = percentile(samples.map((s) => s.eyeAsymmetry), 90);

    const isDroop = asymP90 > TRACKING_THRESHOLDS.faceDroopThreshold;
    const confidence = Math.min(1, samples.length / expected);

    const details = isDroop
      ? `Possible facial droop. Mouth asymmetry ${(mouthP90 * 100).toFixed(1)}%, eye asymmetry ${(
          eyeP90 * 100
        ).toFixed(1)}%.`
      : `Face appears symmetric. Asymmetry score ${(asymP90 * 100).toFixed(1)}%.`;

    setResult({
      type: CheckType.Face,
      outcome: isDroop ? CheckOutcome.Abnormal : CheckOutcome.Normal,
      confidence,
      details,
      rawScore: asymP90,
      timestamp: new Date().toISOString(),
    });
  }, [durationMs]);

  const start = useCallback(() => {
    samplesRef.current = [];
    startedAtRef.current = Date.now();
    lastFrameRef.current = 0;
    setResult(null);
    setProgress(0);
    setFeedback('searching');
    setIsRunning(true);

    stopTimerRef.current = setTimeout(stop, durationMs);
    progressTimerRef.current = setInterval(() => {
      if (!startedAtRef.current) return;
      const elapsed = Date.now() - startedAtRef.current;
      setProgress(Math.min(1, elapsed / durationMs));
    }, 100);
  }, [durationMs, stop]);

  const reset = useCallback(() => {
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    stopTimerRef.current = null;
    progressTimerRef.current = null;
    samplesRef.current = [];
    startedAtRef.current = null;
    setIsRunning(false);
    setFeedback('idle');
    setProgress(0);
    setResult(null);
    setLandmarks(null);
    setLiveAsymmetry(0);
  }, []);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  const onResults = useCallback(
    (results: FaceLandmarkDetectionResultBundle, _vs: Dims, _mirrored: boolean) => {
      // Throttle to TARGET_FPS regardless of camera rate.
      const now = Date.now();
      if (now - lastFrameRef.current < 1000 / TARGET_FPS) return;
      lastFrameRef.current = now;

      if (results.inputImageWidth && results.inputImageHeight) {
        setFrameDims((prev) =>
          prev?.width === results.inputImageWidth && prev?.height === results.inputImageHeight
            ? prev
            : { width: results.inputImageWidth, height: results.inputImageHeight },
        );
      }

      const firstResult = results.results[0];
      const raw = firstResult?.faceLandmarks?.[0];
      if (!raw?.length || raw.length < 468) {
        setLandmarks(null);
        setFeedback((prev) => (prev === 'idle' ? prev : 'searching'));
        return;
      }

      const points: Point2D[] = raw.map((lm) => ({ x: lm.x, y: lm.y }));
      const filtered = filterLandmarks(points, filtersRef.current, now / 1000);
      setLandmarks(filtered);
      const asym = computeFaceAsymmetry(filtered);
      setLiveAsymmetry(asym.asymmetryScore);
      setFeedback('tracking');

      if (!isRunning) return;
      samplesRef.current.push({
        asymmetryScore: asym.asymmetryScore,
        mouthAsymmetry: asym.mouthAsymmetry,
        eyeAsymmetry: asym.eyeAsymmetry,
      });
    },
    [isRunning],
  );

  const onError = useCallback((error: DetectionError) => {
    console.error('[useFastFaceCheck] MediaPipe error:', error.code, error.message);
  }, []);

  const detection = useFaceLandmarkDetection(
    onResults,
    onError,
    RunningMode.LIVE_STREAM,
    FACE_LANDMARKER_MODEL,
    { numFaces: 1, mirrorMode: 'mirror-front-only' },
  );

  return {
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
  };
}
