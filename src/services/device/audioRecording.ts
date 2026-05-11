import { Audio } from 'expo-av';
import { File, Paths } from 'expo-file-system';

export interface AudioRecordingResult {
  uri: string;
  durationMs: number;
}

let recording: Audio.Recording | null = null;
let meteringInterval: ReturnType<typeof setInterval> | null = null;

/** How loud audio needs to be to count as "not silence" (dBFS, typically -160 to 0) */
const SILENCE_THRESHOLD_DB = -40;
/** How long silence must last before auto-stopping (ms) */
const SILENCE_TIMEOUT_MS = 2000;

export type MeteringCallback = (level: number) => void;

/**
 * Start recording audio. Returns the Recording instance.
 * Calls onMetering with normalized levels (0-1) for waveform display.
 * Calls onSilenceTimeout when silence exceeds the threshold duration.
 */
export async function startRecording(
  onMetering?: MeteringCallback,
  onSilenceTimeout?: () => void,
): Promise<Audio.Recording> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  const { recording: rec } = await Audio.Recording.createAsync(
    {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
      android: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
        extension: '.m4a',
        outputFormat: Audio.AndroidOutputFormat.MPEG_4,
        audioEncoder: Audio.AndroidAudioEncoder.AAC,
      },
      ios: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
        extension: '.m4a',
        outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
      },
    },
    (status) => {
      if (status.isRecording && status.metering !== undefined && onMetering) {
        // Convert dBFS (-160..0) to normalized level (0..1)
        const db = status.metering;
        const normalized = Math.min(Math.max((db + 60) / 60, 0), 1);
        onMetering(normalized);
      }
    },
    100, // metering update interval ms
  );

  recording = rec;

  // Silence detection via metering polling
  if (onSilenceTimeout) {
    let lastSpeechTime = Date.now();

    meteringInterval = setInterval(async () => {
      if (!recording) return;
      try {
        const status = await recording.getStatusAsync();
        if (status.isRecording && status.metering !== undefined) {
          if (status.metering > SILENCE_THRESHOLD_DB) {
            lastSpeechTime = Date.now();
          } else if (Date.now() - lastSpeechTime > SILENCE_TIMEOUT_MS) {
            onSilenceTimeout();
          }
        }
      } catch {
        // Recording may have been stopped
      }
    }, 200);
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

  if (!recording) return null;

  const rec = recording;
  recording = null;

  try {
    const status = await rec.getStatusAsync();
    await rec.stopAndUnloadAsync();

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
    });

    const uri = rec.getURI();
    if (!uri) return null;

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
  return recording !== null;
}
