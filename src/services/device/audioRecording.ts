import { captureOwner } from '../../stores/useAuthStore';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  type AudioRecorder,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';

export interface AudioRecordingResult {
  uri: string;
  durationMs: number;
}

let recorder: AudioRecorder | null = null;
let meteringInterval: ReturnType<typeof setInterval> | null = null;

/** How loud audio needs to be to count as "not silence" (dBFS, typically -160 to 0) */
const SILENCE_THRESHOLD_DB = -40;
/** How long silence must last before auto-stopping (ms) */
const SILENCE_TIMEOUT_MS = 2000;
/** Polling cadence for status (ms) — drives both metering callback and silence detection */
const STATUS_POLL_MS = 100;

export type MeteringCallback = (level: number) => void;

/**
 * Start recording audio. Returns the AudioRecorder instance.
 * Calls onMetering with normalized levels (0–1) for waveform display.
 * Calls onSilenceTimeout when silence exceeds the threshold duration.
 */
export async function startRecording(
  onMetering?: MeteringCallback,
  onSilenceTimeout?: () => void,
): Promise<AudioRecorder> {
  const current = captureOwner();
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });

  const rec = new AudioModule.AudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });

  await rec.prepareToRecordAsync();
  if (!current()) {
    rec.release();
    throw new Error('Account changed');
  }
  rec.record();
  recorder = rec;

  if (onMetering || onSilenceTimeout) {
    let lastSpeechTime = Date.now();

    meteringInterval = setInterval(() => {
      if (!recorder) return;
      try {
        const status = recorder.getStatus();
        if (status.isRecording && status.metering !== undefined) {
          const db = status.metering;

          if (onMetering) {
            // Convert dBFS (-60..0) to normalized level (0..1)
            const normalized = Math.min(Math.max((db + 60) / 60, 0), 1);
            onMetering(normalized);
          }

          if (onSilenceTimeout) {
            if (db > SILENCE_THRESHOLD_DB) {
              lastSpeechTime = Date.now();
            } else if (Date.now() - lastSpeechTime > SILENCE_TIMEOUT_MS) {
              onSilenceTimeout();
            }
          }
        }
      } catch {
        // Recorder may have been stopped
      }
    }, STATUS_POLL_MS);
  }

  return rec;
}

/**
 * Stop recording and return the result with URI.
 */
export async function stopRecording(): Promise<AudioRecordingResult | null> {
  if (meteringInterval) {
    clearInterval(meteringInterval);
    meteringInterval = null;
  }

  if (!recorder) return null;

  const current = captureOwner();
  const rec = recorder;
  recorder = null;

  try {
    const status = rec.getStatus();
    await rec.stop();

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    const uri = rec.uri;
    if (!current() || !uri) return null;

    return {
      uri,
      durationMs: status.durationMillis ?? 0,
    };
  } catch {
    return null;
  }
}

/**
 * Read a recorded file as base64 for upload to APIs.
 */
export async function readRecordingAsBase64(uri: string): Promise<string> {
  const file = new File(uri);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function isRecording(): boolean {
  return recorder !== null;
}
