/**
 * On-device speech transcription service.
 *
 * NOTE: Full on-device speech recognition requires a development build
 * with `expo-speech-recognition`. This stub provides the same interface
 * so the rest of the app compiles, and logs a warning at runtime when
 * running inside Expo Go.
 *
 * When you move to a development build, swap the implementation back to
 * use ExpoSpeechRecognitionModule.
 */

export interface TranscriptionResult {
  transcript: string;
  isFinal: boolean;
  confidence: number;
}

/**
 * Start on-device speech recognition.
 * Returns cleanup function.
 *
 * In Expo Go this is a no-op that immediately reports an error.
 */
export function startOnDeviceTranscription(
  _onResult: (result: TranscriptionResult) => void,
  onError?: (error: string) => void,
): () => void {
  console.warn(
    '[onDeviceTranscription] Speech recognition is unavailable in Expo Go. ' +
      'Use a development build with expo-speech-recognition for full support.',
  );
  onError?.('Speech recognition is not available in Expo Go');
  return () => {};
}

/**
 * Stop on-device speech recognition.
 */
export function stopOnDeviceTranscription(): void {
  // no-op in Expo Go
}
