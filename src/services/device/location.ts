import * as Location from 'expo-location';

export interface AppLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

/**
 * Request current location with low accuracy (hundred-meter level).
 * Requests permission if not yet determined.
 */
export async function requestCurrentLocation(): Promise<AppLocation> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) {
    throw new Error('Location permission was denied.');
  }

  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Low,
  });

  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy: location.coords.accuracy,
  };
}
