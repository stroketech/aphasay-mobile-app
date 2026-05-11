import { Camera } from 'react-native-vision-camera';
import * as Location from 'expo-location';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

function mapVisionStatus(status: string): PermissionStatus {
  if (status === 'granted') return 'granted';
  if (status === 'not-determined') return 'undetermined';
  // Treats both 'denied' and 'restricted' as denied for UI purposes.
  return 'denied';
}

// Camera

export async function getCameraStatus(): Promise<PermissionStatus> {
  return mapVisionStatus(Camera.getCameraPermissionStatus());
}

export async function requestCamera(): Promise<boolean> {
  const result = await Camera.requestCameraPermission();
  return result === 'granted';
}

// Microphone

export async function getMicrophoneStatus(): Promise<PermissionStatus> {
  return mapVisionStatus(Camera.getMicrophonePermissionStatus());
}

export async function requestMicrophone(): Promise<boolean> {
  const result = await Camera.requestMicrophonePermission();
  return result === 'granted';
}

// Location

export async function getLocationStatus(): Promise<PermissionStatus> {
  const { status } = await Location.getForegroundPermissionsAsync();
  if (status === 'granted') return 'granted';
  if (status === 'undetermined') return 'undetermined';
  return 'denied';
}

export async function requestLocation(): Promise<boolean> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  return granted;
}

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
