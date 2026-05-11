import { useCallback, useEffect, useRef, useState } from 'react';
import {
  startRecording,
  stopRecording,
} from '../../services/device/audioRecording';
import { transcribeAudio } from '../../services/ai/openaiTranscription';
import { levenshteinSimilarity } from '../../utils/levenshtein';
import { CheckType, CheckOutcome, CheckResult } from '../../types/models';
import { CheckConstants } from '../../config/constants';

const MIN_RECORDING_MS = 2000;

export type SpeechPhase = 'idle' | 'recording' | 'processing' | 'done';

interface UseFastSpeechCheckOptions {
  durationMs: number;
  /** The phrase the user is asked to repeat. */
  targetPhrase?: string;
}

interface FastSpeechCheckState {
  phase: SpeechPhase;
  /** 0..1 progress through the timed recording window. */
  progress: number;
  /** Live mic level (0..1) — drive the Waveform component with this. */
  level: number;
  levels: number[];
  /** Final transcript text, if any. */
  transcript: string | null;
  /** Similarity score 0..1 — populated after stop(). */
  similarity: number | null;
  /** Final result. */
  result: CheckResult | null;
  start: () => Promise<void>;
  /** Stop manually; otherwise the duration timer stops it. */
  stop: () => Promise<void>;
  reset: () => void;
}

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’“”]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Real speech check. Records mic audio for the test window, transcribes via
 * OpenAI Whisper, and scores Levenshtein similarity against the target
 * phrase. Surfaces a live level for the Waveform UI.
 */
export function useFastSpeechCheck(options: UseFastSpeechCheckOptions): FastSpeechCheckState {
  const { durationMs, targetPhrase = CheckConstants.targetPhrase } = options;

  const startedAtRef = useRef<number | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopInFlightRef = useRef(false);

  const [phase, setPhase] = useState<SpeechPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [level, setLevel] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [similarity, setSimilarity] = useState<number | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);

  const clearTimers = () => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  };

  const buildResult = useCallback(
    (transcriptText: string, sim: number, durationMs: number): CheckResult => {
      const hasWords = normalizeForCompare(transcriptText).length > 0;
      let outcome: CheckOutcome;
      let details: string;

      if (!hasWords || durationMs < MIN_RECORDING_MS) {
        outcome = CheckOutcome.Inconclusive;
        details = !hasWords
          ? 'No speech detected. Try again in a quieter spot.'
          : 'Recording too short. Try again and read the full phrase.';
      } else if (sim >= CheckConstants.speechSimilarityThreshold) {
        outcome = CheckOutcome.Normal;
        details = `Heard: "${transcriptText}" — similarity ${(sim * 100).toFixed(0)}%.`;
      } else {
        outcome = CheckOutcome.Abnormal;
        details = `Speech does not match phrase. Heard: "${transcriptText}" — similarity ${(
          sim * 100
        ).toFixed(0)}%.`;
      }

      return {
        type: CheckType.Speech,
        outcome,
        confidence: sim,
        details,
        rawScore: sim,
        timestamp: new Date().toISOString(),
      };
    },
    [],
  );

  const stop = useCallback(async () => {
    if (stopInFlightRef.current) return;
    stopInFlightRef.current = true;

    clearTimers();
    setPhase('processing');

    const recording = await stopRecording();
    const durationMs = recording?.durationMs ?? 0;

    if (!recording?.uri) {
      setResult({
        type: CheckType.Speech,
        outcome: CheckOutcome.Inconclusive,
        confidence: 0,
        details: 'Could not capture audio. Check microphone permissions and try again.',
        timestamp: new Date().toISOString(),
      });
      setPhase('done');
      stopInFlightRef.current = false;
      return;
    }

    let transcriptText = '';
    try {
      transcriptText = await transcribeAudio(recording.uri);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transcription failed';
      setResult({
        type: CheckType.Speech,
        outcome: CheckOutcome.Inconclusive,
        confidence: 0,
        details: `Could not transcribe speech (${msg}). Check your internet connection and OpenAI API key.`,
        timestamp: new Date().toISOString(),
      });
      setTranscript('');
      setSimilarity(0);
      setPhase('done');
      stopInFlightRef.current = false;
      return;
    }

    const sim = levenshteinSimilarity(
      normalizeForCompare(targetPhrase),
      normalizeForCompare(transcriptText),
    );

    setTranscript(transcriptText);
    setSimilarity(sim);
    setResult(buildResult(transcriptText, sim, durationMs));
    setPhase('done');
    stopInFlightRef.current = false;
  }, [buildResult, targetPhrase]);

  const start = useCallback(async () => {
    setResult(null);
    setTranscript(null);
    setSimilarity(null);
    setLevels([]);
    setLevel(0);
    setProgress(0);
    setPhase('recording');
    startedAtRef.current = Date.now();

    try {
      await startRecording((normalized) => {
        setLevel(normalized);
        setLevels((prev) => {
          const next = [...prev, normalized];
          // Cap the rolling buffer so we don't grow unbounded over 15s.
          if (next.length > 100) next.splice(0, next.length - 100);
          return next;
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Recording failed';
      setResult({
        type: CheckType.Speech,
        outcome: CheckOutcome.Inconclusive,
        confidence: 0,
        details: `Could not start recording (${msg}). Check microphone permission.`,
        timestamp: new Date().toISOString(),
      });
      setPhase('done');
      return;
    }

    stopTimerRef.current = setTimeout(() => {
      void stop();
    }, durationMs);
    progressTimerRef.current = setInterval(() => {
      if (!startedAtRef.current) return;
      const elapsed = Date.now() - startedAtRef.current;
      setProgress(Math.min(1, elapsed / durationMs));
    }, 100);
  }, [durationMs, stop]);

  const reset = useCallback(() => {
    clearTimers();
    startedAtRef.current = null;
    setPhase('idle');
    setProgress(0);
    setLevel(0);
    setLevels([]);
    setTranscript(null);
    setSimilarity(null);
    setResult(null);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  return {
    phase,
    progress,
    level,
    levels,
    transcript,
    similarity,
    result,
    start,
    stop,
    reset,
  };
}
