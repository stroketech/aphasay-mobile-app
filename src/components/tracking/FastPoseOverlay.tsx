import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';
import { Point2D } from '../../services/vision/oneEuroFilter';
import { POSE_LEFT_WRIST, POSE_RIGHT_WRIST } from '../../services/vision/landmarkConstants';

const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;
const LEFT_ELBOW = 13;
const RIGHT_ELBOW = 14;

interface FastPoseOverlayProps {
  /** Raw 0..1 normalized landmarks (33 points). */
  landmarks: Point2D[];
  /** Converter from raw landmark to view-pixel coords. Comes from TrackedPoseCameraView. */
  toViewPixel: (lm: Point2D) => Point2D;
  /** Color signal: 0 = green/steady, 1 = red/drifting. */
  driftSignal?: number;
}

/**
 * Reassuring upper-body overlay for the FAST arm check. Draws shoulders,
 * elbows, and wrists with stick figure lines so the user sees the camera
 * is locked onto them. Color shifts toward red when drift is detected.
 *
 * Coordinate mapping is delegated to the `toViewPixel` function supplied
 * by `TrackedPoseCameraView`, which wraps the library's `ViewCoordinator`
 * (handles sensor orientation, front-camera mirror, and cover-crop).
 */
export function FastPoseOverlay({
  landmarks,
  toViewPixel,
  driftSignal = 0,
}: FastPoseOverlayProps) {
  const color = useMemo(() => {
    const t = Math.min(1, Math.max(0, driftSignal));
    if (t < 0.5) {
      const k = t / 0.5;
      const r = Math.round(0 + k * 255);
      const g = Math.round(200 + k * 55);
      return `rgb(${r}, ${g}, 80)`;
    }
    const k = (t - 0.5) / 0.5;
    const g = Math.round(255 - k * 200);
    return `rgb(255, ${g}, 80)`;
  }, [driftSignal]);

  if (!landmarks || landmarks.length < 17) return null;

  const lShoulder = toViewPixel(landmarks[LEFT_SHOULDER]);
  const rShoulder = toViewPixel(landmarks[RIGHT_SHOULDER]);
  const lElbow = toViewPixel(landmarks[LEFT_ELBOW]);
  const rElbow = toViewPixel(landmarks[RIGHT_ELBOW]);
  const lWrist = toViewPixel(landmarks[POSE_LEFT_WRIST]);
  const rWrist = toViewPixel(landmarks[POSE_RIGHT_WRIST]);

  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Shoulder bar */}
      <Line x1={lShoulder.x} y1={lShoulder.y} x2={rShoulder.x} y2={rShoulder.y} stroke={color} strokeWidth={3} strokeOpacity={0.85} />
      {/* Left arm */}
      <Line x1={lShoulder.x} y1={lShoulder.y} x2={lElbow.x} y2={lElbow.y} stroke={color} strokeWidth={3} strokeOpacity={0.85} />
      <Line x1={lElbow.x} y1={lElbow.y} x2={lWrist.x} y2={lWrist.y} stroke={color} strokeWidth={3} strokeOpacity={0.85} />
      {/* Right arm */}
      <Line x1={rShoulder.x} y1={rShoulder.y} x2={rElbow.x} y2={rElbow.y} stroke={color} strokeWidth={3} strokeOpacity={0.85} />
      <Line x1={rElbow.x} y1={rElbow.y} x2={rWrist.x} y2={rWrist.y} stroke={color} strokeWidth={3} strokeOpacity={0.85} />
      {/* Joint dots */}
      {[lShoulder, rShoulder, lElbow, rElbow, lWrist, rWrist].map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={5} fill={color} />
      ))}
    </Svg>
  );
}
