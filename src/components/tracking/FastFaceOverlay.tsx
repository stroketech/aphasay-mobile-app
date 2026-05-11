import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { framePointToView } from 'react-native-mediapipe';
import { Point2D } from '../../services/vision/oneEuroFilter';
import {
  JAW_OUTLINE_INDICES,
  LIP_OUTER_INDICES,
  EYE_LEFT_INDICES,
  EYE_RIGHT_INDICES,
  LEFT_CORNER,
  RIGHT_CORNER,
  NOSE_TIP,
  CHIN,
} from '../../services/vision/landmarkConstants';

interface FastFaceOverlayProps {
  landmarks: Point2D[];
  viewWidth: number;
  viewHeight: number;
  frameWidth: number;
  frameHeight: number;
  /** 0..1 — drives the overlay color (green → amber → red). */
  asymmetry: number;
  /** Always front camera in FAST, but kept explicit. */
  isFrontCamera?: boolean;
}

/**
 * Reassuring, minimal face overlay for the FAST face check. Draws jaw
 * contour, lip contour, eye centers, and the symmetry axis (nose→chin)
 * — all in a single color that shifts from green (symmetric) toward red
 * (asymmetric) so the user gets at-a-glance confidence that the camera
 * is actively seeing them.
 */
export function FastFaceOverlay({
  landmarks,
  viewWidth,
  viewHeight,
  frameWidth,
  frameHeight,
  asymmetry,
  isFrontCamera = true,
}: FastFaceOverlayProps) {
  const toPixel = useMemo(() => {
    const frameDims = { width: frameWidth, height: frameHeight };
    const viewDims = { width: viewWidth, height: viewHeight };
    return (lm: Point2D) => {
      const framePixel = {
        x: lm.x * frameWidth,
        y: (isFrontCamera ? 1 - lm.y : lm.y) * frameHeight,
      };
      return framePointToView(framePixel, frameDims, viewDims, 'cover', false);
    };
  }, [viewWidth, viewHeight, frameWidth, frameHeight, isFrontCamera]);

  // Interpolate color: green (0) → amber (0.35) → red (0.7+)
  const color = useMemo(() => {
    const t = Math.min(1, asymmetry / 0.7);
    if (t < 0.5) {
      // green -> amber
      const k = t / 0.5;
      const r = Math.round(0 + k * 255);
      const g = Math.round(200 + k * 55);
      return `rgb(${r}, ${g}, 80)`;
    }
    // amber -> red
    const k = (t - 0.5) / 0.5;
    const r = 255;
    const g = Math.round(255 - k * 200);
    return `rgb(${r}, ${g}, 80)`;
  }, [asymmetry]);

  if (
    viewWidth <= 0 ||
    viewHeight <= 0 ||
    frameWidth <= 0 ||
    frameHeight <= 0 ||
    !landmarks ||
    landmarks.length < 468
  ) {
    return null;
  }

  const jawPoints = JAW_OUTLINE_INDICES.map((i) => toPixel(landmarks[i]));
  const lipPoints = LIP_OUTER_INDICES.map((i) => toPixel(landmarks[i]));
  const leftEye = toPixel(landmarks[EYE_LEFT_INDICES[0]]);
  const rightEye = toPixel(landmarks[EYE_RIGHT_INDICES[0]]);
  const leftCorner = toPixel(landmarks[LEFT_CORNER]);
  const rightCorner = toPixel(landmarks[RIGHT_CORNER]);
  const noseTip = toPixel(landmarks[NOSE_TIP]);
  const chin = toPixel(landmarks[CHIN]);

  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Jaw contour */}
      <Polyline
        points={jawPoints.map((p) => `${p.x},${p.y}`).join(' ')}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeOpacity={0.9}
      />
      {/* Lip contour */}
      <Polyline
        points={[...lipPoints, lipPoints[0]].map((p) => `${p.x},${p.y}`).join(' ')}
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeOpacity={0.95}
      />
      {/* Symmetry axis */}
      <Line
        x1={noseTip.x}
        y1={noseTip.y}
        x2={chin.x}
        y2={chin.y}
        stroke={color}
        strokeWidth={1.5}
        strokeOpacity={0.6}
        strokeDasharray="4,4"
      />
      {/* Key symmetry points */}
      <Circle cx={leftEye.x} cy={leftEye.y} r={4} fill={color} fillOpacity={0.9} />
      <Circle cx={rightEye.x} cy={rightEye.y} r={4} fill={color} fillOpacity={0.9} />
      <Circle cx={leftCorner.x} cy={leftCorner.y} r={5} fill={color} />
      <Circle cx={rightCorner.x} cy={rightCorner.y} r={5} fill={color} />
    </Svg>
  );
}
