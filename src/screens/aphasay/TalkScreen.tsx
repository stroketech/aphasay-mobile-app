import { captureOwner } from '../../stores/useAuthStore';
import React, { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useAppTheme } from '../../theme';
import { TalkClip } from '../../services/device/talkClip';
import { processUtterance, type PipelineResult } from '../../services/ai/aiPipeline';
import { useSessionStore } from '../../stores/useSessionStore';
import { formatDuration, generateUUID } from '../../utils/formatters';

const titles = {
  idle: 'Record your voice',
  starting: 'Opening microphone…',
  recording: 'Recording',
  stopping: 'Stopping…',
  review: 'Listen to your voice',
  playing: 'Playing recording',
  consent: 'Send this clip?',
  sending: 'Getting words…',
  speaking: 'Reading aloud',
  deleting: 'Deleting…',
  retry: 'Could not delete',
};
type Phase = keyof typeof titles;

export function TalkScreen() {
  const { colors } = useAppTheme();
  const sessionStore = useSessionStore.useApi();
  const [ownsClip] = useState(() => captureOwner());
  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<PipelineResult>();
  const [canSend, setCanSend] = useState(false);
  const [saved, setSaved] = useState(false);
  const current = useRef<Phase>('idle');
  const clip = useRef(new TalkClip());
  const pending = useRef<Promise<void>>(Promise.resolve());
  const request = useRef<AbortController | null>(null);
  const playback = useRef(0);
  const scroll = useRef<ScrollView>(null);

  // A second tap while opening options must never authorize an upload.
  React.useEffect(() => {
    if (phase !== 'consent') return;
    const timer = setTimeout(() => setCanSend(true), 750);
    return () => clearTimeout(timer);
  }, [phase]);

  function show(next: Phase, message = '') {
    setCanSend(false);
    current.current = next;
    setPhase(next);
    setNotice(message);
    scroll.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(message || titles[next]);
  }

  // Cancel synchronously, then wait for native prepare/stop before erasing the file.
  const discard = useCallback(async (message = 'Recording deleted.') => {
    if (current.current === 'idle' || current.current === 'deleting') return;
    const speaking = current.current === 'speaking';
    show('deleting');
    request.current?.abort();
    request.current = null;
    setResult(undefined);
    setSaved(false);
    if (speaking) void Speech.stop().catch(() => {});
    await pending.current.catch(() => {});
    await clip.current.finish().catch(() => {});
    try {
      clip.current.erase();
      clip.current = new TalkClip();
      setSeconds(0);
      show('idle', message);
    } catch {
      show('retry', 'A local file may remain. Try deleting again.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const leave = () =>
        void discard('Practice ended. Check that you are ready before recording again.');
      const sub = AppState.addEventListener('change', (state) => {
        // The system permission dialog can temporarily make iOS inactive.
        if (state === 'background' || (state === 'inactive' && current.current !== 'starting'))
          leave();
      });
      return () => {
        sub.remove();
        leave();
      };
    }, [discard]),
  );

  async function start() {
    if (!ownsClip()) return;
    show('starting');
    const take = clip.current;
    const cancelled = () => !ownsClip() || current.current !== 'starting' || clip.current !== take;
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (cancelled()) return;
      if (!permission.granted)
        return show('idle', 'Microphone off. Allow access in device settings to record.');
      if (AppState.currentState === 'background') return show('idle');
      pending.current = take.start(cancelled, setSeconds, () => {
        if (current.current === 'recording') void stop();
      });
      await pending.current;
      if (!cancelled()) show('recording');
    } catch {
      if (!cancelled()) void discard('Could not record. Check microphone access and try again.');
    }
  }

  async function stop() {
    show('stopping');
    try {
      pending.current = clip.current.finish();
      await pending.current;
      if (current.current !== 'stopping') return;
      setSeconds(clip.current.seconds);
      show('review');
    } catch {
      if (current.current === 'stopping')
        void discard('Could not finish recording. Please try again.');
    }
  }

  function stopListening(failed = false) {
    playback.current++;
    if (current.current === 'speaking') void Speech.stop().catch(() => {});
    clip.current.stopPlayer();
    show('review', failed ? 'Playback interrupted. Try again.' : '');
  }

  async function play(text?: string) {
    const take = clip.current;
    const sequence = ++playback.current;
    const mode = text ? 'speaking' : 'playing';
    show(mode);
    const active = () =>
      ownsClip() && sequence === playback.current && clip.current === take && current.current === mode;
    const done = (failed: boolean) => {
      if (active()) stopListening(failed);
    };
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!active()) return;
      if (text) Speech.speak(text, { onDone: () => done(false), onError: () => done(true) });
      else take.play(done);
    } catch {
      done(true);
    }
  }

  async function send() {
    if (!ownsClip() || current.current !== 'consent' || !canSend || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    show('sending');
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await processUtterance(clip.current.uri, controller.signal);
      if (!ownsClip() || request.current !== controller) return;
      if (controller.signal.aborted) throw new Error();
      setResult(response);
      show('review', 'Check the words below before using them.');
    } catch {
      if (ownsClip() && request.current === controller)
        show(
          'review',
          'No words available. Check your connection and API key. You can still listen.',
        );
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  function save() {
    if (!ownsClip() || !result || saved) return;
    const { transcription, reconstruction, confidenceTier } = result;
    sessionStore.getState().addSession({
      id: generateUUID(),
      timestamp: new Date().toISOString(),
      originalTranscription: transcription,
      reconstructedText: reconstruction.primaryReconstruction,
      alternatives: reconstruction.alternatives,
      confidence: reconstruction.confidence,
      confidenceTier,
      errorTypes: [],
      contextTags: [],
      duration: seconds,
      wasSpoken: false,
    });
    setSaved(true);
  }

  const body = { fontSize: 19, color: colors.onSurface };
  function button(
    label: string,
    action: () => void,
    tone: 'primary' | 'secondary' | 'delete' = 'primary',
  ) {
    const backgroundColor =
      tone === 'primary'
        ? colors.primary
        : tone === 'delete'
          ? colors.errorContainer
          : colors.primaryContainer;
    const color =
      tone === 'primary'
        ? colors.onPrimary
        : tone === 'delete'
          ? colors.onErrorContainer
          : colors.onPrimaryContainer;
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (current.current === phase) action();
        }}
        style={({ pressed }) => ({
          backgroundColor,
          opacity: pressed ? 0.75 : 1,
          minHeight: 64,
          padding: 16,
          justifyContent: 'center',
          borderRadius: 20,
        })}
      >
        <Text style={{ color, textAlign: 'center', fontWeight: '700', fontSize: 20 }}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: 24,
        gap: 16,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      <Text style={{ color: colors.primary, fontSize: 15, letterSpacing: 2, fontWeight: '700' }}>
        VOICE PRACTICE
      </Text>
      <Text
        accessibilityRole="header"
        style={{
          fontSize: 32,
          fontWeight: '700',
          color: phase === 'recording' ? colors.error : colors.onSurface,
        }}
      >
        {titles[phase]}
      </Text>
      {!!notice && (
        <Text accessibilityRole="alert" style={body}>
          {notice}
        </Text>
      )}
      {phase === 'idle' && (
        <>
          <Text style={body}>Start turns on your microphone. Tap Stop when you finish.</Text>
          <View
            style={{
              backgroundColor: colors.primaryContainer,
              padding: 20,
              borderRadius: 20,
              gap: 10,
            }}
          >
            <Text style={{ ...body, fontWeight: '700' }}>On this device</Text>
            <Text style={body}>
              Listen without sending anything. Online transcription is optional.
            </Text>
            <Text style={body}>Leaving this screen or switching apps deletes your clip.</Text>
          </View>
          {button('Start recording', start)}
        </>
      )}
      {phase === 'starting' && button('Cancel', () => discard('Cancelled.'), 'secondary')}
      {phase === 'recording' && (
        <>
          <Text style={{ ...body, fontSize: 34 }}>{formatDuration(seconds)}</Text>
          {button('Stop and review', stop)}
          {button('Discard recording', () => discard(), 'delete')}
          <Text style={body}>Take your time. Pauses are OK.</Text>
        </>
      )}
      {phase === 'review' && (
        <>
          <Text style={body}>Your recording · {formatDuration(seconds)}</Text>
          {button('Play recording', () => play())}
          {button('Delete recording', () => discard(), 'delete')}
          {!result ? (
            <>
              <Text style={body}>Want to see the words? You can review what gets sent first.</Text>
              {button('Online transcription options', () => show('consent'), 'secondary')}
            </>
          ) : (
            <>
              <Text style={{ ...body, fontWeight: '700' }}>Transcript</Text>
              <Text selectable style={body}>
                {result.transcription}
              </Text>
              <Text style={{ ...body, fontWeight: '700' }}>Suggested message</Text>
              {[
                result.reconstruction.primaryReconstruction,
                ...result.reconstruction.alternatives,
              ].map((text, i) => (
                <View key={i} style={{ gap: 8 }}>
                  <Text selectable style={body}>
                    {text}
                  </Text>
                  {button('Read option ' + (i + 1) + ' aloud', () => play(text), 'secondary')}
                </View>
              ))}
              <Text style={body}>
                {saved
                  ? 'Text saved. Deleting audio keeps your saved text.'
                  : 'Others using this app can see saved text in History. The caregiver dashboard shows the session count.'}
              </Text>
              {!saved && button('Save text to History', save, 'secondary')}
            </>
          )}
        </>
      )}
      {(phase === 'playing' || phase === 'speaking') &&
        button('Stop playback', () => stopListening())}
      {phase === 'consent' && (
        <>
          <Text style={body}>
            OpenAI will receive this recording and its transcript to suggest wording. Your API key
            may be charged.
          </Text>
          <Text style={body}>
            Words may be wrong. Deleting the clip here cannot recall data already sent.
          </Text>
          {button('Keep on device', () => show('review'))}
          {canSend && button('Send once to OpenAI', send, 'secondary')}
        </>
      )}
      {phase === 'sending' &&
        button('Cancel request', () => {
          request.current?.abort();
          request.current = null;
          show('review', 'Cancelled. Data may already have been sent.');
        })}
      {phase === 'retry' && button('Retry deletion', () => discard(), 'delete')}
    </ScrollView>
  );
}
