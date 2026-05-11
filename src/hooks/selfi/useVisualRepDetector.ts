import { useEffect, useRef, useState } from 'react';

export interface VisualRepEvent {
  /** Peak signal reached during the hold (0..1). */
  peakAccuracy: number;
  /** Active hold duration in ms. */
  holdMs: number;
  /** Wallclock onset. */
  onsetMs: number;
}

interface UseVisualRepDetectorOptions {
  enabled: boolean;
  /**
   * 0..1 activation signal for whatever pose this exercise is checking.
   * For smile detection this should be the min/avg of MediaPipe's
   * `mouthSmileLeft` and `mouthSmileRight` blendshape scores.
   */
  signal: number;
  onRep: (event: VisualRepEvent) => void;
  /** Signal must reach this to engage. Default 0.35. */
  engageThreshold?: number;
  /** Signal must drop below this to release. Default 0.15. */
  releaseThreshold?: number;
  /** Minimum continuous hold before a rep completes (ms). Default 300. */
  minHoldMs?: number;
  /** Cooldown after a rep before another can engage (ms). Default 250. */
  cooldownMs?: number;
}

/**
 * Generic hold-release rep detector. State machine:
 *
 *   idle ── signal >= engageThreshold ──> holding (track peak, start timer)
 *   holding ── signal <= releaseThreshold ──> idle (emit rep if held >= minHoldMs)
 *
 * No baseline, no normalization, no landmark math — the *signal* is expected
 * to be a calibration-free 0..1 confidence from the model itself.
 */
export function useVisualRepDetector({
  enabled,
  signal,
  onRep,
  engageThreshold = 0.35,
  releaseThreshold = 0.15,
  minHoldMs = 300,
  cooldownMs = 250,
}: UseVisualRepDetectorOptions) {
  const [isHolding, setIsHolding] = useState(false);
  const [liveActivation, setLiveActivation] = useState(0);

  const holdingRef = useRef(false);
  const onsetRef = useRef(0);
  const peakRef = useRef(0);
  const lastRepEndRef = useRef(0);
  const onRepRef = useRef(onRep);

  useEffect(() => {
    onRepRef.current = onRep;
  }, [onRep]);

  // Reset on enable transitions.
  useEffect(() => {
    if (!enabled) {
      holdingRef.current = false;
      setIsHolding(false);
      setLiveActivation(0);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const value = Math.min(1, Math.max(0, signal));
    setLiveActivation(value);

    const now = Date.now();

    if (value >= engageThreshold) {
      if (!holdingRef.current && now - lastRepEndRef.current >= cooldownMs) {
        holdingRef.current = true;
        onsetRef.current = now;
        peakRef.current = value;
        setIsHolding(true);
      } else if (holdingRef.current) {
        peakRef.current = Math.max(peakRef.current, value);
      }
      return;
    }

    if (!holdingRef.current) return;
    if (value > releaseThreshold) return; // hysteresis band — don't release yet

    const holdMs = now - onsetRef.current;
    holdingRef.current = false;
    setIsHolding(false);
    lastRepEndRef.current = now;

    if (holdMs >= minHoldMs) {
      onRepRef.current({
        peakAccuracy: peakRef.current,
        holdMs,
        onsetMs: onsetRef.current,
      });
    }
  }, [enabled, signal, engageThreshold, releaseThreshold, minHoldMs, cooldownMs]);

  return {
    isHolding,
    liveActivation,
    /** Kept for API back-compat; no baseline phase needed anymore. */
    isCalibrating: false,
  };
}
