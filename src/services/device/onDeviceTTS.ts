import * as Speech from 'expo-speech';

export interface TTSOptions {
  language?: string;
  pitch?: number;
  rate?: number;
  voice?: string;
}

/**
 * Speak text using the device's built-in TTS engine.
 * Falls back to this when OpenAI/ElevenLabs TTS is unavailable.
 */
export async function speak(text: string, options?: TTSOptions): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    Speech.speak(text, {
      language: options?.language ?? 'en-US',
      pitch: options?.pitch ?? 1.0,
      rate: options?.rate ?? 0.9,
      voice: options?.voice,
      onDone: () => resolve(),
      onError: (error) => reject(error),
    });
  });
}

/**
 * Stop all ongoing speech.
 */
export function stopSpeaking(): void {
  Speech.stop();
}

/**
 * Check if the device is currently speaking.
 */
export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}

/**
 * Get available voices on the device.
 */
export async function getAvailableVoices(): Promise<Speech.Voice[]> {
  return Speech.getAvailableVoicesAsync();
}
