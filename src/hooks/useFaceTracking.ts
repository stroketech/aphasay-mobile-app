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

// Path to the bundled MediaPipe face landmarker model
const FACE_LANDMARKER_MODEL = require('../../assets/models/face_landmarker.task');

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

  const calibrationData = useSelfiStore((s) => s.calibrationData);
  const updateTrackingScores = useSelfiStore((s) => s.updateTrackingScores);

  const onResults = useCallback(
    (results: FaceLandmarkDetectionResultBundle, _viewSize: Dims, _mirrored: boolean) => {
      const now = Date.now();
      if (now - lastProcessedRef.current < frameInterval) return;
      lastProcessedRef.current = now;

      const firstResult = results.results[0];
      if (!firstResult?.faceLandmarks?.[0]?.length) {
        setIsTracking(false);
        return;
      }

      setIsTracking(true);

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
    [calibrationData, frameInterval, updateTrackingScores],
  );

  const onError = useCallback((error: DetectionError) => {
    console.error('[useFaceTracking] MediaPipe error:', error.code, error.message);
  }, []);

  const detection: MediaPipeSolution = useFaceLandmarkDetection(
    onResults,
    onError,
    enabled ? RunningMode.LIVE_STREAM : RunningMode.IMAGE,
    FACE_LANDMARKER_MODEL,
  );

  return {
    landmarks,
    isTracking,
    /** The full MediaPipeSolution — pass directly to MediapipeCamera's `solution` prop */
    detection,
  };
}
