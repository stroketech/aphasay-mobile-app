import { useCallback, useEffect, useRef, useState } from 'react';
import {
  analyzeArmPose,
  type BodyPoseResult,
  type WristBaseline,
} from '../../services/vision/bodyPose';
import type { PoseFrame } from '../../components/tracking/TrackedPoseCameraView';
import { CheckType, CheckOutcome, CheckResult } from '../../types/models';
import { TRACKING_THRESHOLDS } from '../../services/vision/landmarkConstants';

const TARGET_FPS = 15;
const CALIBRATION_MS = 1500;
const MIN_VALID_FRAMES = 30; // ~2s at 15fps

export type ArmFeedback = 'idle' | 'searching' | 'calibrating' | 'tracking';

interface UseFastArmCheckOptions {
  /** Total test duration including calibration phase. */
  durationMs: number;
}

interface FastArmCheckState {
  isRunning: boolean;
  feedback: ArmFeedback;
  progress: number;
  result: CheckResult | null;
  /** Most-recent pose frame (raw landmarks + view-pixel converter) for overlay. */
  poseFrame: PoseFrame | null;
  /** Live drift signal 0..1 — drives overlay color while testing. */
  liveDrift: number;
  /** Pass to TrackedPoseCameraView's onPose. */
  onPose: (frame: PoseFrame | null) => void;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

/**
 * Real arm drift check. Pose camera reports wrist landmarks; we calibrate a
 * baseline during the first second, then track downward drift for the rest
 * of the window.
 */
export function useFastArmCheck(options: UseFastArmCheckOptions): FastArmCheckState {
  const { durationMs } = options;

  const baselineRef = useRef<WristBaseline | null>(null);
  const samplesRef = useRef<BodyPoseResult[]>([]);
  const visibleFramesRef = useRef(0);
  const totalFramesRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState<ArmFeedback>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [poseFrame, setPoseFrame] = useState<PoseFrame | null>(null);
  const [liveDrift, setLiveDrift] = useState(0);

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
    const totalFrames = totalFramesRef.current;
    const visibleFrames = visibleFramesRef.current;
    const expected = Math.max(1, Math.floor((durationMs / 1000) * TARGET_FPS));

    if (visibleFrames < MIN_VALID_FRAMES || samples.length === 0) {
      setResult({
        type: CheckType.Arms,
        outcome: CheckOutcome.Inconclusive,
        confidence: visibleFrames / expected,
        details:
          'Could not see both wrists clearly. Prop your phone so the camera frames your head and both arms, then try again.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const maxDrift = Math.max(...samples.map((s) => s.maxDrift));
    const maxLeftDrift = Math.max(...samples.map((s) => s.leftArmDrift));
    const maxRightDrift = Math.max(...samples.map((s) => s.rightArmDrift));
    const isDrift = maxDrift > TRACKING_THRESHOLDS.armDriftThreshold;

    let details: string;
    if (!isDrift) {
      details = `Arms held steady — max drift ${(maxDrift * 100).toFixed(1)}%.`;
    } else if (maxLeftDrift > maxRightDrift) {
      details = `Left arm drifted down ${(maxLeftDrift * 100).toFixed(
        1,
      )}%. May indicate right-side weakness.`;
    } else {
      details = `Right arm drifted down ${(maxRightDrift * 100).toFixed(
        1,
      )}%. May indicate left-side weakness.`;
    }

    const confidence = Math.min(1, visibleFrames / totalFrames);

    setResult({
      type: CheckType.Arms,
      outcome: isDrift ? CheckOutcome.Abnormal : CheckOutcome.Normal,
      confidence,
      details,
      rawScore: maxDrift,
      timestamp: new Date().toISOString(),
    });
  }, [durationMs]);

  const start = useCallback(() => {
    baselineRef.current = null;
    samplesRef.current = [];
    visibleFramesRef.current = 0;
    totalFramesRef.current = 0;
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
    baselineRef.current = null;
    samplesRef.current = [];
    visibleFramesRef.current = 0;
    totalFramesRef.current = 0;
    startedAtRef.current = null;
    setIsRunning(false);
    setFeedback('idle');
    setProgress(0);
    setResult(null);
    setPoseFrame(null);
    setLiveDrift(0);
  }, []);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  const onPose = useCallback(
    (frame: PoseFrame | null) => {
      const now = Date.now();
      if (now - lastFrameRef.current < 1000 / TARGET_FPS) return;
      lastFrameRef.current = now;

      setPoseFrame(frame);

      const incoming = frame?.rawLandmarks ?? null;

      if (!isRunning) {
        if (!incoming) setFeedback('searching');
        else setFeedback('tracking');
        return;
      }

      totalFramesRef.current += 1;

      if (!incoming || incoming.length < 17) {
        setFeedback('searching');
        return;
      }

      visibleFramesRef.current += 1;

      const elapsed = startedAtRef.current ? now - startedAtRef.current : 0;

      // Continuous baseline accrual during the first CALIBRATION_MS.
      if (elapsed < CALIBRATION_MS) {
        setFeedback('calibrating');
        const { newBaseline } = analyzeArmPose(incoming, null);
        if (newBaseline) baselineRef.current = newBaseline;
        return;
      }

      setFeedback('tracking');
      if (!baselineRef.current) return;

      const { result: r } = analyzeArmPose(incoming, baselineRef.current);
      if (r) {
        samplesRef.current.push(r);
        // Scale drift to overlay signal: armDriftThreshold (0.05) -> 1.0 saturation.
        setLiveDrift(Math.min(1, r.maxDrift / TRACKING_THRESHOLDS.armDriftThreshold));
      }
    },
    [isRunning],
  );

  return {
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
  };
}
