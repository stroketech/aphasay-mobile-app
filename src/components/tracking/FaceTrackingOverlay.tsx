import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Polyline, Line, Ellipse, Text as SvgText, G } from 'react-native-svg';
import { framePointToView } from 'react-native-mediapipe';
import { Point2D } from '../../services/vision/oneEuroFilter';
import {
  LIP_OUTER_INDICES,
  LIP_INNER_INDICES,
  JAW_OUTLINE_INDICES,
  EYE_LEFT_INDICES,
  EYE_RIGHT_INDICES,
  JAW_CENTER,
  INNER_LOWER_LIP,
  LEFT_CORNER,
  RIGHT_CORNER,
  NOSE_TIP,
  CHIN,
  TRACKING_COLORS,
  DOT_RADII,
  STROKE_WIDTHS,
  TRACKING_THRESHOLDS,
} from '../../services/vision/landmarkConstants';
import { computeTongueZone } from '../../services/vision/scoringEngine';
import { TrackingLayers } from '../../types/models';

interface FaceTrackingOverlayProps {
  landmarks: Point2D[];
  viewWidth: number;
  viewHeight: number;
  frameWidth: number;
  frameHeight: number;
  jawOpeningPct: number;
  lipSpreadPct: number;
  layers: TrackingLayers;
  /**
   * Set true for the front (selfie) camera.
   *
   * Coordinate pipeline:
   *   - vision-camera always mirrors the SELFIE PREVIEW horizontally
   *     (per its v4 ORIENTATION docs), but the FRAME PROCESSOR receives
   *     the raw, un-mirrored sensor frame. The two mirrors cancel, so we
   *     leave x untouched.
   *   - On Android the sensor frame arrives with the y axis inverted
     *     relative to the preview, so we flip y for the front camera.
   *   - framePointToView handles aspect-ratio cover-crop scale + offset.
   */
  isFrontCamera?: boolean;
}

export function FaceTrackingOverlay({
  landmarks,
  viewWidth,
  viewHeight,
  frameWidth,
  frameHeight,
  jawOpeningPct,
  lipSpreadPct,
  layers,
  isFrontCamera = false,
}: FaceTrackingOverlayProps) {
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

  // Pre-compute all point sets
  const outerLipPoints = useMemo(
    () => LIP_OUTER_INDICES.map((idx) => toPixel(landmarks[idx])),
    [landmarks, toPixel],
  );
  const innerLipPoints = useMemo(
    () => LIP_INNER_INDICES.map((idx) => toPixel(landmarks[idx])),
    [landmarks, toPixel],
  );
  const jawPoints = useMemo(
    () => JAW_OUTLINE_INDICES.map((idx) => toPixel(landmarks[idx])),
    [landmarks, toPixel],
  );
  const eyeLeftPoints = useMemo(
    () => EYE_LEFT_INDICES.map((idx) => toPixel(landmarks[idx])),
    [landmarks, toPixel],
  );
  const eyeRightPoints = useMemo(
    () => EYE_RIGHT_INDICES.map((idx) => toPixel(landmarks[idx])),
    [landmarks, toPixel],
  );

  // Key landmark positions in pixels
  const jawCenterPx = useMemo(() => toPixel(landmarks[JAW_CENTER]), [landmarks, toPixel]);
  const innerLowerLipPx = useMemo(() => toPixel(landmarks[INNER_LOWER_LIP]), [landmarks, toPixel]);
  const leftCornerPx = useMemo(() => toPixel(landmarks[LEFT_CORNER]), [landmarks, toPixel]);
  const rightCornerPx = useMemo(() => toPixel(landmarks[RIGHT_CORNER]), [landmarks, toPixel]);
  const noseTipPx = useMemo(() => toPixel(landmarks[NOSE_TIP]), [landmarks, toPixel]);
  const chinPx = useMemo(() => toPixel(landmarks[CHIN]), [landmarks, toPixel]);

  // Upper lip center (LM 0) for jaw ruler
  const upperLipCenterPx = useMemo(() => toPixel(landmarks[0]), [landmarks, toPixel]);
  // Lower lip center (LM 17) for jaw ruler
  const lowerLipCenterPx = useMemo(() => toPixel(landmarks[17]), [landmarks, toPixel]);

  // Tongue zone
  const tongueZone = useMemo(() => {
    if (jawOpeningPct <= TRACKING_THRESHOLDS.tongueZoneMinJawOpening) return null;
    const innerLeft = toPixel(landmarks[LIP_INNER_INDICES[0]]);
    const innerRight = toPixel(landmarks[LIP_INNER_INDICES[10]]);
    const innerLipSpread = Math.abs(innerRight.x - innerLeft.x);
    const jawOpening = Math.abs(innerLowerLipPx.y - jawCenterPx.y);
    return computeTongueZone({
      innerLowerLipY: innerLowerLipPx.y,
      innerLowerLipX: innerLowerLipPx.x,
      jawCenterY: jawCenterPx.y,
      jawCenterX: jawCenterPx.x,
      innerLipSpread,
      jawOpeningPx: jawOpening,
      jawOpeningPct,
    });
  }, [landmarks, jawOpeningPct, innerLowerLipPx, jawCenterPx, toPixel]);

  if (landmarks.length < 468) return null;

  const polylineStr = (points: { x: number; y: number }[]) =>
    points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${viewWidth} ${viewHeight}`}>
      {/* Outer lip contour */}
      {layers.contour && (
        <G>
          <Polyline
            points={polylineStr(outerLipPoints)}
            fill="none"
            stroke={TRACKING_COLORS.outerLip}
            strokeWidth={STROKE_WIDTHS.outerLipContour}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.9}
          />
          {layers.landmarks &&
            outerLipPoints.map((p, i) => (
              <Circle
                key={`ol-${i}`}
                cx={p.x}
                cy={p.y}
                r={DOT_RADII.outerLip}
                fill={TRACKING_COLORS.outerLip}
              />
            ))}
        </G>
      )}

      {/* Inner lip contour */}
      {layers.contour && (
        <G>
          <Polyline
            points={polylineStr(innerLipPoints)}
            fill="none"
            stroke={TRACKING_COLORS.innerLip}
            strokeWidth={STROKE_WIDTHS.innerLipContour}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.9}
          />
          {layers.landmarks &&
            innerLipPoints.map((p, i) => (
              <Circle
                key={`il-${i}`}
                cx={p.x}
                cy={p.y}
                r={DOT_RADII.innerLip}
                fill={TRACKING_COLORS.innerLip}
              />
            ))}
        </G>
      )}

      {/* Jaw outline */}
      {layers.contour && (
        <G>
          {layers.landmarks &&
            jawPoints.map((p, i) => (
              <Circle
                key={`jaw-${i}`}
                cx={p.x}
                cy={p.y}
                r={DOT_RADII.jawOutline}
                fill={TRACKING_COLORS.jawOutline}
              />
            ))}
          {/* Jaw center (always visible, pink) */}
          <Circle
            cx={jawCenterPx.x}
            cy={jawCenterPx.y}
            r={DOT_RADII.jawCenter}
            fill={TRACKING_COLORS.jawCenter}
          />
        </G>
      )}

      {/* Eye landmarks */}
      {layers.landmarks && (
        <G opacity={0.5}>
          {eyeLeftPoints.map((p, i) => (
            <Circle
              key={`el-${i}`}
              cx={p.x}
              cy={p.y}
              r={DOT_RADII.eye}
              fill={TRACKING_COLORS.eyeLeft}
            />
          ))}
          {eyeRightPoints.map((p, i) => (
            <Circle
              key={`er-${i}`}
              cx={p.x}
              cy={p.y}
              r={DOT_RADII.eye}
              fill={TRACKING_COLORS.eyeRight}
            />
          ))}
        </G>
      )}

      {/* Tongue zone (orange ellipse) */}
      {layers.tongue && tongueZone && (
        <Ellipse
          cx={tongueZone.cx}
          cy={tongueZone.cy}
          rx={tongueZone.rx}
          ry={tongueZone.ry}
          fill={TRACKING_COLORS.tongueZone}
          opacity={TRACKING_THRESHOLDS.tongueZoneOpacity}
        />
      )}

      {/* Symmetry axis (dashed vertical line nose to chin) */}
      {layers.symmetry && (
        <Line
          x1={noseTipPx.x}
          y1={noseTipPx.y}
          x2={chinPx.x}
          y2={chinPx.y}
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth={STROKE_WIDTHS.symmetryAxis}
          strokeDasharray="5,5"
        />
      )}

      {/* Jaw opening ruler (amber vertical bracket) */}
      {layers.measurements && (
        <G>
          {/* Vertical line from upper to lower lip center */}
          <Line
            x1={upperLipCenterPx.x + 20}
            y1={upperLipCenterPx.y}
            x2={lowerLipCenterPx.x + 20}
            y2={lowerLipCenterPx.y}
            stroke={TRACKING_COLORS.jawRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
            strokeDasharray="2,3"
          />
          {/* Top cap */}
          <Line
            x1={upperLipCenterPx.x + 15}
            y1={upperLipCenterPx.y}
            x2={upperLipCenterPx.x + 25}
            y2={upperLipCenterPx.y}
            stroke={TRACKING_COLORS.jawRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
          />
          {/* Bottom cap */}
          <Line
            x1={lowerLipCenterPx.x + 15}
            y1={lowerLipCenterPx.y}
            x2={lowerLipCenterPx.x + 25}
            y2={lowerLipCenterPx.y}
            stroke={TRACKING_COLORS.jawRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
          />
          {/* Label */}
          <SvgText
            x={upperLipCenterPx.x + 30}
            y={(upperLipCenterPx.y + lowerLipCenterPx.y) / 2 + 3}
            fill={TRACKING_COLORS.jawRuler}
            fontSize={9}
            fontFamily="monospace"
          >
            {Math.round(jawOpeningPct * 100)}%
          </SvgText>
        </G>
      )}

      {/* Lip spread ruler (indigo horizontal bracket) */}
      {layers.measurements && (
        <G>
          <Line
            x1={leftCornerPx.x}
            y1={leftCornerPx.y - 15}
            x2={rightCornerPx.x}
            y2={rightCornerPx.y - 15}
            stroke={TRACKING_COLORS.lipRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
            strokeDasharray="2,3"
          />
          {/* Left cap */}
          <Line
            x1={leftCornerPx.x}
            y1={leftCornerPx.y - 20}
            x2={leftCornerPx.x}
            y2={leftCornerPx.y - 10}
            stroke={TRACKING_COLORS.lipRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
          />
          {/* Right cap */}
          <Line
            x1={rightCornerPx.x}
            y1={rightCornerPx.y - 20}
            x2={rightCornerPx.x}
            y2={rightCornerPx.y - 10}
            stroke={TRACKING_COLORS.lipRuler}
            strokeWidth={STROKE_WIDTHS.ruler}
          />
          {/* Label */}
          <SvgText
            x={(leftCornerPx.x + rightCornerPx.x) / 2}
            y={leftCornerPx.y - 22}
            fill={TRACKING_COLORS.lipRuler}
            fontSize={9}
            fontFamily="monospace"
            textAnchor="middle"
          >
            {Math.round(Math.abs(rightCornerPx.x - leftCornerPx.x))}px
          </SvgText>
        </G>
      )}
    </Svg>
  );
}
