import React, { useCallback } from 'react';
import { View, StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import {
  MediapipeCamera,
  usePoseDetection,
  RunningMode,
  type PoseDetectionResultBundle,
  type DetectionError,
  type ViewCoordinator,
} from 'react-native-mediapipe';
import { Point2D } from '../../services/vision/oneEuroFilter';

// Model file resolved natively (parallel to face_landmarker.task):
//   android/app/src/main/assets/pose_landmarker.task
//   iOS bundle resource pose_landmarker.task (after `expo prebuild` for iOS)
const POSE_LANDMARKER_MODEL = 'pose_landmarker.task';

export interface PoseFrame {
  /** Raw 0..1 normalized landmarks in the model's sensor space. */
  rawLandmarks: Point2D[];
  /**
   * Maps a raw landmark to its view-pixel position, with the camera's
   * sensor→display rotation, mirror, and cover-crop applied. Uses the
   * library's `BaseViewCoordinator` so it stays correct as orientation
   * changes at runtime.
   */
  toViewPixel: (lm: Point2D) => Point2D;
}

interface TrackedPoseCameraViewProps {
  style?: StyleProp<ViewStyle>;
  /** Whether to actively run MediaPipe pose detection. Off = plain camera feed. */
  trackingEnabled?: boolean;
  /** Fires every result frame with raw landmarks + a view-pixel converter. */
  onPose?: (frame: PoseFrame | null) => void;
}

/**
 * Front-camera-only pose tracking view. Used by the FAST arm check so the
 * person can self-test by propping their phone up.
 */
export function TrackedPoseCameraView({
  style,
  trackingEnabled = true,
  onPose,
}: TrackedPoseCameraViewProps) {
  const device = useCameraDevice('front');

  const onResults = useCallback(
    (results: PoseDetectionResultBundle, vc: ViewCoordinator) => {
      const first = results.results[0];
      const points = first?.landmarks?.[0];
      if (!points || points.length === 0) {
        onPose?.(null);
        return;
      }
      const frameDims = vc.getFrameDims({
        inferenceTime: results.inferenceTime,
        inputImageWidth: results.inputImageWidth,
        inputImageHeight: results.inputImageHeight,
      });
      onPose?.({
        rawLandmarks: points.map((p) => ({ x: p.x, y: p.y })),
        toViewPixel: (lm) => vc.convertPoint(frameDims, lm),
      });
    },
    [onPose],
  );

  const onError = useCallback((error: DetectionError) => {
    console.error('[TrackedPoseCameraView] MediaPipe error:', error.code, error.message);
  }, []);

  // Always LIVE_STREAM. Swapping running modes while a frame processor
  // is active causes `IllegalArgumentException: Attempting to call
  // detectLiveStream while not using RunningMode.LIVE_STREAM` in the
  // native bridge. The `trackingEnabled` flag is enforced below by
  // mounting/unmounting MediapipeCamera instead.
  const detection = usePoseDetection(
    { onResults, onError },
    RunningMode.LIVE_STREAM,
    POSE_LANDMARKER_MODEL,
    { numPoses: 1, mirrorMode: 'mirror-front-only' },
  );

  if (!device) return null;

  return (
    <View style={[styles.container, style]}>
      {trackingEnabled ? (
        <MediapipeCamera style={styles.camera} solution={detection} activeCamera="front" />
      ) : (
        <Camera style={StyleSheet.absoluteFill} device={device} isActive={true} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
});
