import { useRef, useCallback, useState } from 'react';
import {
  useFaceLandmarkDetection,
  type FaceLandmarkDetectionResultBundle,
  RunningMode,
  type DetectionError,
  type Dims,
  type MediaPipeSolution,
} from 'react-native-mediapipe';
import {
  createLandmarkFilters,
  filterLandmarks,
  Point2D,
} from '../services/vision/oneEuroFilter';
import {
  LEFT_CORNER,
  RIGHT_CORNER,
  JAW_CENTER,
  INNER_LOWER_LIP,
  LIP_INNER_INDICES,
  TRACKING_THRESHOLDS,
} from '../services/vision/landmarkConstants';
import {
  computeJawOpeningPct,
  computeLipSpreadPct,
} from '../services/vision/scoringEngine';
import { computeSymmetryScore } from '../services/vision/symmetryCalculator';
import { useSelfiStore } from '../stores/useSelfiStore';

// Filename of the MediaPipe face landmarker model, resolved natively.
// Android: android/app/src/main/assets/face_landmarker.task
// iOS: bundle resource face_landmarker.task (after `expo prebuild` for iOS)
const FACE_LANDMARKER_MODEL = 'face_landmarker.task';

interface UseFaceTrackingOptions {
  enabled?: boolean;
  targetFps?: number;
}

export function useFaceTracking(options: UseFaceTrackingOptions = {}) {
  const { enabled = true, targetFps = 15 } = options;

  const filtersRef = useRef(createLandmarkFilters(478));
  const lastProcessedRef = useRef(0);
  const frameInterval = 1000 / targetFps;

  const [landmarks, setLandmarks] = useState<Point2D[] | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [frameDims, setFrameDims] = useState<{ width: number; height: number } | null>(null);
  /**
   * MediaPipe blendshape scores for the current frame. Keys are the
   * ARKit-style category names (e.g. mouthSmileLeft, jawOpen). Values are
   * the model's confidence 0..1 that the expression is present. Empty
   * object when no face is tracked.
   */
  const [blendshapes, setBlendshapes] = useState<Record<string, number>>({});

  const calibrationData = useSelfiStore((s) => s.calibrationData);
  const updateTrackingScores = useSelfiStore((s) => s.updateTrackingScores);

  const onResults = useCallback(
    (results: FaceLandmarkDetectionResultBundle, _viewSize: Dims, _mirrored: boolean) => {
      // Bail early when disabled — the detector itself always runs in
      // LIVE_STREAM mode (see below) to avoid a runtime mismatch between
      // the frame-processor pipeline and the detector's running mode.
      if (!enabled) return;

      const now = Date.now();
      if (now - lastProcessedRef.current < frameInterval) return;
      lastProcessedRef.current = now;

      if (results.inputImageWidth && results.inputImageHeight) {
        setFrameDims((prev) =>
          prev?.width === results.inputImageWidth && prev?.height === results.inputImageHeight
            ? prev
            : { width: results.inputImageWidth, height: results.inputImageHeight },
        );
      }

      const firstResult = results.results[0];
      if (!firstResult?.faceLandmarks?.[0]?.length) {
        setIsTracking(false);
        setBlendshapes({});
        return;
      }

      setIsTracking(true);

      // Pull blendshapes if present. The Android native bridge stores the
      // category name under `label`; the TypeScript types call it
      // `categoryName`. Read both so we work regardless of platform/version.
      const rawCategories =
        (firstResult as any)?.faceBlendshapes?.[0]?.categories ?? [];
      if (Array.isArray(rawCategories) && rawCategories.length > 0) {
        const map: Record<string, number> = {};
        for (const c of rawCategories) {
          const name = (c?.label ?? c?.categoryName) as string | undefined;
          if (typeof name === 'string') map[name] = Number(c?.score ?? 0);
        }
        setBlendshapes(map);
      }

      // Extract first face's landmarks as Point2D[]
      const rawLandmarks: Point2D[] = firstResult.faceLandmarks[0].map(
        (lm) => ({ x: lm.x, y: lm.y }),
      );

      // Apply OneEuro filtering
      const timestamp = now / 1000;
      const filtered = filterLandmarks(rawLandmarks, filtersRef.current, timestamp);
      setLandmarks(filtered);

      // Compute metrics using existing vision services
      if (filtered.length < 468) return;

      const jawCenter = filtered[JAW_CENTER];
      const innerLowerLip = filtered[INNER_LOWER_LIP];
      const leftCorner = filtered[LEFT_CORNER];
      const rightCorner = filtered[RIGHT_CORNER];

      const jawOpeningPx = Math.abs(innerLowerLip.y - jawCenter.y);
      const lipSpreadPx = Math.abs(rightCorner.x - leftCorner.x);

      const jawOpeningPct = calibrationData
        ? computeJawOpeningPct(jawOpeningPx, calibrationData.jawMaxPx)
        : jawOpeningPx;
      const lipSpreadPct = calibrationData
        ? computeLipSpreadPct(lipSpreadPx, calibrationData.lipSpreadMaxPx)
        : lipSpreadPx;

      const symmetry = computeSymmetryScore(filtered);

      const tongueZoneVisible = jawOpeningPct > TRACKING_THRESHOLDS.tongueZoneMinJawOpening;

      updateTrackingScores({
        jawOpeningPx,
        jawOpeningPct,
        lipSpreadPx,
        lipSpreadPct,
        symmetryScore: symmetry.overallScore,
        tongueZoneVisible,
        jawMotionOnsetMs: now,
      });
    },
    [enabled, calibrationData, frameInterval, updateTrackingScores],
  );

  const onError = useCallback((error: DetectionError) => {
    console.error('[useFaceTracking] MediaPipe error:', error.code, error.message);
  }, []);

  // IMPORTANT: always LIVE_STREAM. Swapping running modes at runtime
  // while a frame-processor is active leaves the JS frame processor calling
  // `detectLiveStream` on a detector that's been reconfigured to IMAGE
  // mode, which throws `IllegalArgumentException` in the native bridge.
  // Use the `enabled` flag to gate work in onResults instead.
  const detection: MediaPipeSolution = useFaceLandmarkDetection(
    onResults,
    onError,
    RunningMode.LIVE_STREAM,
    FACE_LANDMARKER_MODEL,
  );

  return {
    landmarks,
    isTracking,
    /** Camera frame dimensions in sensor orientation; needed to map landmarks correctly. */
    frameDims,
    /** MediaPipe blendshape scores keyed by name (e.g. blendshapes.mouthSmileLeft). */
    blendshapes,
    /** The full MediaPipeSolution — pass directly to MediapipeCamera's `solution` prop */
    detection,
  };
}
