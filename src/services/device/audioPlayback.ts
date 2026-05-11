import { Audio, AVPlaybackStatus } from 'expo-av';
import { File, Paths } from 'expo-file-system';

let sound: Audio.Sound | null = null;

/**
 * Play audio from a URI and await completion.
 */
export async function playFromURI(uri: string): Promise<void> {
  await stop();

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
  });

  const { sound: s } = await Audio.Sound.createAsync({ uri });
  sound = s;

  return new Promise<void>((resolve) => {
    s.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
      if (status.isLoaded && status.didJustFinish) {
        s.unloadAsync();
        sound = null;
        resolve();
      }
    });
    s.playAsync();
  });
}

/**
 * Play audio from an ArrayBuffer (e.g. from TTS API response).
 * Writes to a temp file since expo-av needs a URI.
 */
export async function playFromArrayBuffer(buffer: ArrayBuffer, ext: string = '.mp3'): Promise<void> {
  const tempFile = new File(Paths.cache, `playback_${Date.now()}${ext}`);
  const bytes = new Uint8Array(buffer);
  tempFile.write(bytes);
  return playFromURI(tempFile.uri);
}

/**
 * Stop current playback immediately.
 */
export async function stop(): Promise<void> {
  if (sound) {
    try {
      await sound.stopAsync();
      await sound.unloadAsync();
    } catch {
      // Already unloaded
    }
    sound = null;
  }
}

export function isPlaying(): boolean {
  return sound !== null;
}
