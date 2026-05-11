import { useCallback, useEffect, useRef, useState } from 'react';
import {
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
  getRecordingPermissionsAsync,
} from 'expo-audio';

export interface SpeechRepEvent {
  /** Wallclock time of utterance onset (ms since epoch). */
  onsetMs: number;
  /** How long the burst lasted, in milliseconds. */
  durationMs: number;
  /** Peak normalized level reached during the burst (0..1). */
  peakLevel: number;
  /** Average normalized level during the burst. */
  averageLevel: number;
}

interface UseSpeechRepDetectorOptions {
  enabled: boolean;
  onRep: (event: SpeechRepEvent) => void;
  /** Normalized level (0..1) that counts as "sound". Default 0.5 (50% of meter). */
  speakingThreshold?: number;
  /** Quiet duration (ms) that ends a burst. Default 140. */
  silenceEndMs?: number;
  /** Minimum burst duration to count as a rep (ms). Default 60. */
  minRepDurationMs?: number;
  /** Cooldown between reps (ms). Default 100. */
  cooldownMs?: number;
}

const POLL_INTERVAL_MS = 60;
// expo-audio reports metering in dBFS. Noise floor sets where the meter
// reads 0% — anything below this is treated as silence. Lower number =
// more sensitive (quieter sounds register).
const NOISE_FLOOR_DB = -38;

/**
 * Volume-based rep counter. Listens to the mic and fires `onRep` every time
 * the user makes a sound (burst above threshold, ending in silence).
 * No word recognition — purely loudness-based.
 *
 * Built on `useAudioRecorder` from expo-audio, but uses an explicit poll
 * loop (instead of `useAudioRecorderState`) so the silence-end timer keeps
 * firing even when the metering value plateaus at the noise floor.
 */
export function useSpeechRepDetector({
  enabled,
  onRep,
  speakingThreshold = 0.5,
  silenceEndMs = 140,
  minRepDurationMs = 60,
  cooldownMs = 100,
}: UseSpeechRepDetectorOptions) {
  const [currentLevel, setCurrentLevel] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Detector machine state lives in refs so polling never re-creates closures.
  const speakingRef = useRef(false);
  const onsetRef = useRef(0);
  const peakRef = useRef(0);
  const sumRef = useRef(0);
  const samplesRef = useRef(0);
  const lastQuietAtRef = useRef(0);
  const lastRepEndRef = useRef(0);
  const onRepRef = useRef(onRep);

  useEffect(() => {
    onRepRef.current = onRep;
  }, [onRep]);

  // Drives the rep machine. Pure function over a single normalized sample.
  const processLevel = useCallback(
    (level: number) => {
      setCurrentLevel(level);
      const now = Date.now();

      if (level >= speakingThreshold) {
        if (!speakingRef.current && now - lastRepEndRef.current >= cooldownMs) {
          speakingRef.current = true;
          onsetRef.current = now;
          peakRef.current = level;
          sumRef.current = level;
          samplesRef.current = 1;
          setIsSpeaking(true);
        } else if (speakingRef.current) {
          peakRef.current = Math.max(peakRef.current, level);
          sumRef.current += level;
          samplesRef.current += 1;
        }
        lastQuietAtRef.current = 0;
        return;
      }

      // Sub-threshold sample.
      if (!speakingRef.current) return;

      if (lastQuietAtRef.current === 0) lastQuietAtRef.current = now;
      if (now - lastQuietAtRef.current < silenceEndMs) {
        sumRef.current += level;
        samplesRef.current += 1;
        return;
      }

      const durationMs = lastQuietAtRef.current - onsetRef.current;
      speakingRef.current = false;
      setIsSpeaking(false);
      lastRepEndRef.current = now;
      lastQuietAtRef.current = 0;

      if (durationMs >= minRepDurationMs) {
        onRepRef.current({
          onsetMs: onsetRef.current,
          durationMs,
          peakLevel: peakRef.current,
          averageLevel: samplesRef.current > 0 ? sumRef.current / samplesRef.current : 0,
        });
      }
    },
    [speakingThreshold, silenceEndMs, minRepDurationMs, cooldownMs],
  );

  // Single recorder instance; lifecycle is tied to this component.
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });

  useEffect(() => {
    if (!enabled) {
      setIsListening(false);
      setIsSpeaking(false);
      setCurrentLevel(0);
      speakingRef.current = false;
      return;
    }

    let cancelled = false;
    let pollId: ReturnType<typeof setInterval> | null = null;

    (async () => {
      try {
        // Confirm permission before touching the recorder.
        const existing = await getRecordingPermissionsAsync();
        if (!existing.granted) {
          const requested = await requestRecordingPermissionsAsync();
          if (!requested.granted) {
            console.warn('[useSpeechRepDetector] mic permission denied');
            return;
          }
        }

        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        if (cancelled) return;

        await recorder.prepareToRecordAsync();
        if (cancelled) return;

        recorder.record();
        setIsListening(true);

        // Poll regardless of metering-value changes — guarantees the silence
        // timer can still close out an utterance even when the floor is flat.
        pollId = setInterval(() => {
          try {
            const status = recorder.getStatus();
            const db = status.metering;
            if (db == null) {
              // Treat as silence so utterances still close.
              processLevel(0);
              return;
            }
            const normalized = Math.min(
              Math.max((db - NOISE_FLOOR_DB) / -NOISE_FLOOR_DB, 0),
              1,
            );
            processLevel(normalized);
          } catch (err) {
            // Recorder might have been torn down already; ignore.
          }
        }, POLL_INTERVAL_MS);
      } catch (err) {
        console.error('[useSpeechRepDetector] start failed', err);
      }
    })();

    return () => {
      cancelled = true;
      if (pollId) clearInterval(pollId);
      setIsListening(false);
      setIsSpeaking(false);
      setCurrentLevel(0);
      speakingRef.current = false;
      try {
        recorder.stop();
      } catch {
        // Already stopped; harmless.
      }
    };
  }, [enabled, recorder, processLevel]);

  return { currentLevel, isSpeaking, isListening };
}
