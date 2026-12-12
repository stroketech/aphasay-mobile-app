import { captureOwner } from '../../stores/useAuthStore';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Pressable, Animated, Easing } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import {
  Text,
  Avatar,
  ActivityIndicator,
  IconButton,
  Snackbar,
} from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { Waveform } from '../../components/feedback/Waveform';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { useTalkStore } from '../../stores/useTalkStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { useSessionStore } from '../../stores/useSessionStore';
import {
  startRecording,
  stopRecording,
  isRecording,
} from '../../services/device/audioRecording';
import { stop as stopPlayback } from '../../services/device/audioPlayback';
import { processUtterance, speakText } from '../../services/ai/aiPipeline';
import {
  impactLight,
  impactMedium,
  notificationSuccess,
  notificationError,
} from '../../services/device/haptics';
import { generateUUID, formatDuration } from '../../utils/formatters';
import { AphaSayStackParamList } from '../../types/navigation';
import { ConversationSession } from '../../types/models';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'Talk'>;

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;

export function TalkScreen({}: Props) {
  const theme = useAppTheme();

  const talk = useTalkStore.useApi();
  const viewState = useTalkStore((s) => s.viewState);
  const waveformLevels = useTalkStore((s) => s.waveformLevels);
  const reconstruction = useTalkStore((s) => s.reconstruction);
  const confidenceTier = useTalkStore((s) => s.confidenceTier);
  const errorMessage = useTalkStore((s) => s.errorMessage);
  const originalTranscription = useTalkStore((s) => s.originalTranscription);

  const profile = useProfileStore((s) => s.profile);
  const familyMembers = useProfileStore((s) => s.familyMembers);
  const sessions = useSessionStore((s) => s.sessions);
  const addSession = useSessionStore((s) => s.addSession);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const recordingStartRef = useRef<number>(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isStoppingRef = useRef<boolean>(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation while recording
  useEffect(() => {
    if (viewState !== 'recording') {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [viewState, pulseAnim]);

  // Cleanup on unmount: stop any in-flight recording or playback
  useEffect(() => {
    return () => {
      if (isRecording()) {
        stopRecording().catch(() => {});
      }
      stopPlayback().catch(() => {});
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, []);

  const stopTimer = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  const handleStop = useCallback(async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;
    stopTimer();

    const store = talk.getState();
    if (store.viewState !== 'recording') {
      isStoppingRef.current = false;
      return;
    }

    impactLight();
    store.setViewState('processing');

    try {
      const recording = await stopRecording();
      if (!recording?.uri) {
        store.setError('No audio captured. Try again.');
        notificationError();
        return;
      }

      store.setRecordingDuration(recording.durationMs);

      const result = await processUtterance(
        recording.uri,
        profile,
        familyMembers,
        sessions.slice(0, 10),
      );

      store.setTranscription(result.transcription);
      store.setReconstruction(result.reconstruction);

      const session: ConversationSession = {
        id: generateUUID(),
        timestamp: new Date().toISOString(),
        originalTranscription: result.transcription,
        reconstructedText: result.reconstruction.primaryReconstruction,
        alternatives: result.reconstruction.alternatives,
        confidence: result.reconstruction.confidence,
        confidenceTier: result.confidenceTier,
        errorTypes: result.reconstruction.errorTypes,
        contextTags: result.reconstruction.contextTags,
        duration: recording.durationMs,
        audioUrl: recording.uri,
        wasSpoken: false,
      };
      addSession(session);

      notificationSuccess();
    } catch (err: any) {
      const msg =
        err?.message ?? 'Could not process your speech. Check your API keys in Settings.';
      talk.getState().setError(msg);
      notificationError();
    } finally {
      isStoppingRef.current = false;
    }
  }, [profile, familyMembers, sessions, addSession, talk]);

  const handleStart = useCallback(async () => {
    const currentOwner = captureOwner();
    const perm = await requestRecordingPermissionsAsync();
    if (!currentOwner()) return;
    if (!perm.granted) {
      setSnackbar('Microphone permission is required to record.');
      return;
    }

    const store = talk.getState();
    store.reset();
    store.setViewState('recording');
    setElapsedMs(0);
    recordingStartRef.current = Date.now();
    isStoppingRef.current = false;
    impactMedium();

    tickRef.current = setInterval(() => {
      setElapsedMs(Date.now() - recordingStartRef.current);
    }, 100);

    try {
      await startRecording(
        (level) => {
          const current = talk.getState().waveformLevels;
          const next = [...current.slice(-59), level];
          talk.getState().updateWaveform(next);
        },
        () => {
          // Silence-detected auto-stop
          if (currentOwner()) handleStop();
        },
      );
    } catch (err: any) {
      stopTimer();
      const msg = err?.message ?? 'Could not start recording.';
      talk.getState().setError(msg);
      notificationError();
    }
  }, [handleStop, talk]);

  const handleSpeak = useCallback(
    async (text: string) => {
      if (!text || isSpeaking) return;
      setIsSpeaking(true);
      try {
        await speakText(
          text,
          profile?.voiceCloneId,
          profile?.communicationPreferences.preferredVoice ?? 'nova',
        );
      } catch {
        setSnackbar('Couldn\'t play audio.');
      } finally {
        setIsSpeaking(false);
      }
    },
    [isSpeaking, profile],
  );

  const handleReset = () => {
    stopPlayback().catch(() => {});
    setElapsedMs(0);
    talk.getState().reset();
  };

  // ─── Render states ─────────────────────────────────────────

  const renderIdle = () => (
    <View style={styles.stateContainer}>
      <View style={{ alignItems: 'center', gap: Spacing.sm }}>
        <Text
          variant="labelLarge"
          style={{ color: theme.colors.onSurfaceVariant, letterSpacing: 1.5 }}
        >
          READY
        </Text>
        <Text variant="displaySmall" style={{ fontWeight: '700', textAlign: 'center' }}>
          Tap to speak
        </Text>
        <Text
          variant="bodyMedium"
          style={{
            color: theme.colors.onSurfaceVariant,
            textAlign: 'center',
            paddingHorizontal: Spacing.lg,
          }}
        >
          Speak naturally — AphaSay will reconstruct your message and read it aloud
        </Text>
      </View>

      <Pressable onPress={handleStart} accessibilityLabel="Start recording">
        {({ pressed }) => (
          <Animated.View
            style={{ transform: [{ scale: pressed ? 0.96 : 1 }] }}
          >
            <LinearGradient
              colors={[theme.colors.primary, theme.colors.tertiary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.micButton}
            >
              <Avatar.Icon
                icon="microphone"
                size={120}
                style={{ backgroundColor: 'transparent' }}
                color={theme.colors.onPrimary}
              />
            </LinearGradient>
          </Animated.View>
        )}
      </Pressable>

      <Text
        variant="labelMedium"
        style={{ color: theme.colors.onSurfaceVariant, opacity: 0.7 }}
      >
        Auto-stops after a short pause
      </Text>
    </View>
  );

  const renderRecording = () => (
    <View style={styles.stateContainer}>
      <View style={{ alignItems: 'center', gap: Spacing.xs }}>
        <View style={styles.recordingBadge}>
          <View
            style={[styles.recordingDot, { backgroundColor: theme.colors.error }]}
          />
          <Text
            variant="labelLarge"
            style={{ color: theme.colors.error, fontWeight: '700', letterSpacing: 1.5 }}
          >
            RECORDING
          </Text>
        </View>
        <Text variant="displaySmall" style={{ fontWeight: '700' }}>
          {formatDuration(Math.floor(elapsedMs / 1000))}
        </Text>
      </View>

      <View style={styles.waveformWrap}>
        <Waveform levels={waveformLevels} height={120} barCount={48} />
      </View>

      <Pressable onPress={handleStop} accessibilityLabel="Stop recording">
        {({ pressed }) => (
          <Animated.View
            style={{ transform: [{ scale: pulseAnim }, { scale: pressed ? 0.95 : 1 }] }}
          >
            <LinearGradient
              colors={[theme.colors.error, '#7A0007']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.micButton}
            >
              <Avatar.Icon
                icon="stop"
                size={96}
                style={{ backgroundColor: 'transparent' }}
                color={theme.colors.onError}
              />
            </LinearGradient>
          </Animated.View>
        )}
      </Pressable>

      <Text
        variant="labelMedium"
        style={{ color: theme.colors.onSurfaceVariant, opacity: 0.7 }}
      >
        Tap to stop, or pause to auto-stop
      </Text>
    </View>
  );

  const renderProcessing = () => (
    <View style={styles.stateContainer}>
      <LinearGradient
        colors={[theme.colors.primaryContainer, theme.colors.tertiaryContainer]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.processingCard}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text
          variant="titleLarge"
          style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}
        >
          Reconstructing
        </Text>
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onPrimaryContainer, opacity: 0.8, textAlign: 'center' }}
        >
          Transcribing your voice and shaping it into a clear message…
        </Text>
      </LinearGradient>
    </View>
  );

  const renderResult = () => {
    const primary = reconstruction?.primaryReconstruction ?? '';
    const alts = reconstruction?.alternatives ?? [];

    return (
      <ScrollView
        contentContainerStyle={styles.resultContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Reconstruction hero */}
        <LinearGradient
          colors={[theme.colors.primaryContainer, theme.colors.tertiaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.reconstructHero}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text
              variant="labelLarge"
              style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75, letterSpacing: 1 }}
            >
              YOUR MESSAGE
            </Text>
            {confidenceTier && (
              <ConfidenceBadge
                tier={confidenceTier}
                confidence={reconstruction?.confidence ?? 0}
              />
            )}
          </View>
          <Text
            variant="headlineMedium"
            style={{
              color: theme.colors.onPrimaryContainer,
              fontWeight: '700',
              lineHeight: 36,
            }}
          >
            {primary}
          </Text>
          {originalTranscription ? (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.colors.onPrimaryContainer + '22',
                paddingTop: Spacing.sm,
              }}
            >
              <Text
                variant="labelSmall"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.7 }}
              >
                You said
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.85, fontStyle: 'italic' }}
              >
                “{originalTranscription}”
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {/* Speak This — primary action */}
        <Pressable
          onPress={() => handleSpeak(primary)}
          disabled={isSpeaking || !primary}
          style={({ pressed }) => [
            styles.speakBtn,
            { transform: [{ scale: pressed ? 0.98 : 1 }], opacity: isSpeaking ? 0.6 : 1 },
          ]}
        >
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.tertiary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.speakBtnInner}
          >
            <Avatar.Icon
              icon={isSpeaking ? 'volume-medium' : 'volume-high'}
              size={48}
              style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
              color={theme.colors.onPrimary}
            />
            <View style={{ flex: 1 }}>
              <Text
                variant="titleLarge"
                style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
              >
                {isSpeaking ? 'Speaking…' : 'Speak this'}
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onPrimary, opacity: 0.9 }}
              >
                Tap to hear it
              </Text>
            </View>
          </LinearGradient>
        </Pressable>

        {/* Alternatives */}
        {alts.length > 0 && (
          <View style={{ gap: Spacing.sm }}>
            <Text
              variant="titleMedium"
              style={{ fontWeight: '700' }}
            >
              Did you mean…
            </Text>
            {alts.map((alt, i) => (
              <Pressable
                key={i}
                onPress={() => handleSpeak(alt)}
                disabled={isSpeaking}
                style={({ pressed }) => [
                  styles.altCard,
                  {
                    backgroundColor: theme.colors.surfaceVariant,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <Avatar.Icon
                  icon="text-box-outline"
                  size={36}
                  style={{ backgroundColor: theme.colors.secondaryContainer }}
                  color={theme.colors.onSecondaryContainer}
                />
                <Text
                  variant="bodyLarge"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    flex: 1,
                    fontWeight: '500',
                  }}
                >
                  {alt}
                </Text>
                <IconButton
                  icon="volume-high"
                  iconColor={theme.colors.primary}
                  size={22}
                />
              </Pressable>
            ))}
          </View>
        )}

        {/* Try again */}
        <Pressable
          onPress={handleReset}
          style={({ pressed }) => [
            styles.tryAgain,
            {
              borderColor: theme.colors.outline,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Avatar.Icon
            icon="refresh"
            size={28}
            style={{ backgroundColor: 'transparent' }}
            color={theme.colors.primary}
          />
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.primary, fontWeight: '600' }}
          >
            Try again
          </Text>
        </Pressable>
      </ScrollView>
    );
  };

  const renderError = () => (
    <View style={styles.stateContainer}>
      <LinearGradient
        colors={[theme.colors.errorContainer, theme.colors.surfaceVariant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.errorCard}
      >
        <Avatar.Icon
          icon="alert-circle-outline"
          size={64}
          style={{ backgroundColor: theme.colors.error }}
          color={theme.colors.onError}
        />
        <Text
          variant="titleLarge"
          style={{ color: theme.colors.onErrorContainer, fontWeight: '700', textAlign: 'center' }}
        >
          Something went wrong
        </Text>
        <Text
          variant="bodyMedium"
          style={{
            color: theme.colors.onErrorContainer,
            opacity: 0.85,
            textAlign: 'center',
          }}
        >
          {errorMessage}
        </Text>
      </LinearGradient>

      <Pressable
        onPress={handleReset}
        style={({ pressed }) => [
          styles.speakBtn,
          { transform: [{ scale: pressed ? 0.98 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={[theme.colors.primary, theme.colors.tertiary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.speakBtnInner}
        >
          <Avatar.Icon
            icon="refresh"
            size={40}
            style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
            color={theme.colors.onPrimary}
          />
          <Text
            variant="titleLarge"
            style={{ color: theme.colors.onPrimary, fontWeight: '700', flex: 1 }}
          >
            Try again
          </Text>
        </LinearGradient>
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {viewState === 'idle' && renderIdle()}
      {viewState === 'recording' && renderRecording()}
      {viewState === 'processing' && renderProcessing()}
      {viewState === 'result' && renderResult()}
      {viewState === 'error' && renderError()}

      <Snackbar
        visible={snackbar !== null}
        onDismiss={() => setSnackbar(null)}
        duration={3000}
      >
        {snackbar ?? ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stateContainer: {
    flex: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  micButton: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  waveformWrap: {
    width: '100%',
    paddingHorizontal: Spacing.md,
  },
  processingCard: {
    width: '100%',
    borderRadius: SHAPE_LARGE,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  resultContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  reconstructHero: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  speakBtn: {
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
  },
  speakBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  altCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: SHAPE_MEDIUM,
  },
  tryAgain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  errorCard: {
    width: '100%',
    borderRadius: SHAPE_LARGE,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
});
