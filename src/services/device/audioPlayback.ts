import { captureOwner } from '../../stores/useAuthStore';
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';

let player: AudioPlayer | null = null;

/**
 * Play audio from a URI and await completion.
 */
export async function playFromURI(uri: string): Promise<void> {
  const current = captureOwner();
  await stop();
  if (!current()) return;

  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
  });

  if (!current()) return;
  return new Promise<void>((resolve) => {
    const p = createAudioPlayer(uri);
    player = p;

    const sub = p.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        sub.remove();
        if (player === p) {
          p.remove();
          player = null;
        }
        resolve();
      }
    });

    p.play();
  });
}

/**
 * Play audio from an ArrayBuffer (e.g. from TTS API response).
 * Writes to a temp file since expo-audio needs a URI.
 */
export async function playFromArrayBuffer(
  buffer: ArrayBuffer,
  ext: string = '.mp3',
): Promise<void> {
  const tempFile = new File(Paths.cache, `playback_${Date.now()}${ext}`);
  const bytes = new Uint8Array(buffer);
  tempFile.write(bytes);
  return playFromURI(tempFile.uri);
}

/**
 * Stop current playback immediately.
 */
export async function stop(): Promise<void> {
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // Already released
    }
    player = null;
  }
}

export function isPlaying(): boolean {
  return player !== null;
}
