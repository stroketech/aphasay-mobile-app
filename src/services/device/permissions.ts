import { VisionCamera } from 'react-native-vision-camera';
import * as Location from 'expo-location';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

function mapVisionCameraStatus(status: string): PermissionStatus {
  if (status === 'authorized') return 'granted';
  if (status === 'not-determined') return 'undetermined';
  return 'denied';
}

function mapExpoStatus(granted: boolean, canAskAgain: boolean, status: string): PermissionStatus {
  if (granted || status === 'granted') return 'granted';
  if (status === 'undetermined') return 'undetermined';
  return 'denied';
}

// Camera

export async function getCameraStatus(): Promise<PermissionStatus> {
  const status = VisionCamera.cameraPermissionStatus;
  return mapVisionCameraStatus(status);
}

export async function requestCamera(): Promise<boolean> {
  return VisionCamera.requestCameraPermission();
}

// Microphone

export async function getMicrophoneStatus(): Promise<PermissionStatus> {
  const status = VisionCamera.microphonePermissionStatus;
  return mapVisionCameraStatus(status);
}

export async function requestMicrophone(): Promise<boolean> {
  return VisionCamera.requestMicrophonePermission();
}

// Location

export async function getLocationStatus(): Promise<PermissionStatus> {
  const { status, granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
  return mapExpoStatus(granted, canAskAgain, status);
}

export async function requestLocation(): Promise<boolean> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  return granted;
}

// Speech Recognition — handled by expo-speech-recognition at usage time

/**
 * Request all permissions needed for the FAST Check flow.
 * Returns an object indicating which permissions were granted.
 */
export async function requestAllFastCheckPermissions(): Promise<{
  camera: boolean;
  microphone: boolean;
  location: boolean;
}> {
  const [camera, microphone, location] = await Promise.all([
    requestCamera(),
    requestMicrophone(),
    requestLocation(),
  ]);
  return { camera, microphone, location };
}
