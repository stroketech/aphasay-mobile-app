import { Camera } from 'expo-camera';
import * as Location from 'expo-location';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

function mapStatus(granted: boolean, canAskAgain: boolean, status: string): PermissionStatus {
  if (granted || status === 'granted') return 'granted';
  if (status === 'undetermined') return 'undetermined';
  return 'denied';
}

// Camera

export async function getCameraStatus(): Promise<PermissionStatus> {
  const { status, granted, canAskAgain } = await Camera.getCameraPermissionsAsync();
  return mapStatus(granted, canAskAgain, status);
}

export async function requestCamera(): Promise<boolean> {
  const { granted } = await Camera.requestCameraPermissionsAsync();
  return granted;
}

// Microphone

export async function getMicrophoneStatus(): Promise<PermissionStatus> {
  const { status, granted, canAskAgain } = await Camera.getMicrophonePermissionsAsync();
  return mapStatus(granted, canAskAgain, status);
}

export async function requestMicrophone(): Promise<boolean> {
  const { granted } = await Camera.requestMicrophonePermissionsAsync();
  return granted;
}

// Location

export async function getLocationStatus(): Promise<PermissionStatus> {
  const { status, granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
  return mapStatus(granted, canAskAgain, status);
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
