import React from 'react';
import { View, StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { MediapipeCamera } from 'react-native-mediapipe';
import { useFaceTracking } from '../../hooks/useFaceTracking';
import { FaceTrackingOverlay } from './FaceTrackingOverlay';
import { useSelfiStore } from '../../stores/useSelfiStore';

interface TrackedCameraViewProps {
  facing?: 'front' | 'back';
  style?: StyleProp<ViewStyle>;
  trackingEnabled?: boolean;
  overlayEnabled?: boolean;
}

export function TrackedCameraView({
  facing = 'front',
  style,
  trackingEnabled = true,
  overlayEnabled = true,
}: TrackedCameraViewProps) {
  const device = useCameraDevice(facing);
  const trackingScores = useSelfiStore((s) => s.trackingScores);
  const trackingLayers = useSelfiStore((s) => s.trackingLayers);

  const {
    landmarks,
    isTracking,
    frameDims,
    detection,
  } = useFaceTracking({ enabled: trackingEnabled });

  if (!device) return null;

  const viewDims = detection.cameraViewDimensions;

  return (
    <View style={[styles.container, style]}>
      {trackingEnabled ? (
        <MediapipeCamera
          style={styles.camera}
          solution={detection}
          activeCamera={facing}
        />
      ) : (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
        />
      )}
      {overlayEnabled && isTracking && landmarks && viewDims && frameDims && (
        <FaceTrackingOverlay
          landmarks={landmarks}
          viewWidth={viewDims.width}
          viewHeight={viewDims.height}
          frameWidth={frameDims.width}
          frameHeight={frameDims.height}
          jawOpeningPct={trackingScores.jawOpeningPct}
          lipSpreadPct={trackingScores.lipSpreadPct}
          layers={trackingLayers}
          isFrontCamera={facing === 'front'}
        />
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
