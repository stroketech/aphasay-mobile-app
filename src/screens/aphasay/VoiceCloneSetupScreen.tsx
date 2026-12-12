import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Avatar, Button, List, ProgressBar, Chip } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import {
  startRecording,
  stopRecording,
  isRecording,
} from '../../services/device/audioRecording';
import {
  createVoiceClone,
  getElevenLabsSubscription,
  type ElevenLabsSubscription,
} from '../../services/ai/elevenLabs';
import { useProfileStore } from '../../stores/useProfileStore';
import { VoiceCloneStatus } from '../../types/models';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { Waveform } from '../../components/feedback/Waveform';

const SAMPLE_PROMPTS = [
  'The quick brown fox jumps over the lazy dog.',
  'A journey of a thousand miles begins with a single step.',
  'Hello, my name is — and I would like to be heard.',
  'Please pass me a glass of water when you have a moment.',
  "I'm feeling great today, thanks for asking.",
];

const MAX_RECORDING_MS = 12_000;
const MIN_RECORDING_MS = 3_000;

type Phase = 'intro' | 'recording' | 'review' | 'uploading' | 'done' | 'error';

export function VoiceCloneSetupScreen() {
  const theme = useAppTheme();
  const profile = useProfileStore((s) => s.profile);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const [phase, setPhase] = useState<Phase>('intro');
  const [sampleUris, setSampleUris] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<ElevenLabsSubscription | null>(null);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const recordingStartRef = useRef<number | null>(null);

  const status = profile?.voiceCloneStatus ?? VoiceCloneStatus.None;

  useEffect(() => {
    void (async () => {
      const sub = await getElevenLabsSubscription();
      setSubscription(sub);
      setSubscriptionChecked(true);
    })();
  }, []);

  useEffect(
    () => () => {
      // Best-effort cleanup if the user leaves mid-recording.
      if (isRecording()) {
        void stopRecording();
      }
    },
    [],
  );

  const handleStartRecording = useCallback(async () => {
    setErrorMsg(null);
    setLevels([]);
    setPhase('recording');
    recordingStartRef.current = Date.now();
    try {
      await startRecording((level) => {
        setLevels((prev) => {
          const next = [...prev, level];
          if (next.length > 100) next.splice(0, next.length - 100);
          return next;
        });
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start recording';
      setErrorMsg(msg);
      setPhase('intro');
    }
  }, []);

  const handleStopRecording = useCallback(async () => {
    const startedAt = recordingStartRef.current ?? Date.now();
    const elapsed = Date.now() - startedAt;
    const rec = await stopRecording();
    if (!rec?.uri) {
      setErrorMsg('No audio captured.');
      setPhase('intro');
      return;
    }
    if (elapsed < MIN_RECORDING_MS) {
      setErrorMsg(`That was too short — try again and aim for at least ${MIN_RECORDING_MS / 1000}s.`);
      setPhase('intro');
      return;
    }
    setSampleUris((prev) => [...prev, rec.uri]);
    setPhase('review');
  }, []);

  const handleAcceptSample = useCallback(() => {
    if (activeIndex + 1 < SAMPLE_PROMPTS.length) {
      setActiveIndex((i) => i + 1);
      setPhase('intro');
    } else {
      void submitClone();
    }
  }, [activeIndex]);

  const handleRetakeSample = useCallback(() => {
    setSampleUris((prev) => prev.slice(0, -1));
    setPhase('intro');
  }, []);

  const submitClone = useCallback(async () => {
    setPhase('uploading');
    updateProfile({ voiceCloneStatus: VoiceCloneStatus.Processing });
    try {
      const name = profile?.name ? `${profile.name} (AphaSay)` : 'AphaSay voice';
      const voiceId = await createVoiceClone(name, sampleUris);
      updateProfile({
        voiceCloneId: voiceId,
        voiceCloneStatus: VoiceCloneStatus.Ready,
      });
      setPhase('done');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice clone failed';
      setErrorMsg(msg);
      updateProfile({ voiceCloneStatus: VoiceCloneStatus.Failed });
      setPhase('error');
    }
  }, [profile?.name, sampleUris, updateProfile]);

  const renderIntro = () => (
    <View style={styles.body}>
      {subscriptionChecked && subscription && !subscription.canCloneVoices && (
        <Card mode="contained" style={{ backgroundColor: theme.custom.warningContainer }}>
          <Card.Title
            title="Voice cloning unavailable on this plan"
            titleStyle={{ color: theme.custom.onWarningContainer }}
            subtitle={`ElevenLabs plan: ${subscription.tier}`}
            subtitleStyle={{ color: theme.custom.onWarningContainer }}
            left={(props) => (
              <Avatar.Icon
                {...props}
                icon="alert"
                style={{ backgroundColor: theme.custom.warning }}
                color={theme.custom.onWarning}
              />
            )}
          />
          <Card.Content>
            <Text variant="bodySmall" style={{ color: theme.custom.onWarningContainer }}>
              Instant Voice Cloning requires a Creator (or higher) plan. You can still record
              samples, but the upload step will fail until you upgrade.
            </Text>
          </Card.Content>
        </Card>
      )}

      <Card mode="contained">
        <Card.Title
          title={`Sample ${activeIndex + 1} of ${SAMPLE_PROMPTS.length}`}
          subtitle="Tap the mic, read the line clearly, then stop."
          left={(props) => <Avatar.Icon {...props} icon="microphone-outline" />}
        />
        <Card.Content>
          <Text variant="titleMedium" style={{ marginTop: Spacing.xs, fontStyle: 'italic' }}>
            “{SAMPLE_PROMPTS[activeIndex]}”
          </Text>
        </Card.Content>
      </Card>

      <ProgressBar progress={activeIndex / SAMPLE_PROMPTS.length} style={styles.progress} />

      {errorMsg && (
        <Card mode="contained" style={{ backgroundColor: theme.colors.errorContainer }}>
          <Card.Content>
            <Text variant="bodyMedium" style={{ color: theme.colors.onErrorContainer }}>
              {errorMsg}
            </Text>
          </Card.Content>
        </Card>
      )}

      <Button
        mode="contained"
        icon="record-circle"
        onPress={handleStartRecording}
        contentStyle={{ minHeight: 56 }}
      >
        {sampleUris.length === 0 ? 'Start recording samples' : `Record sample ${activeIndex + 1}`}
      </Button>
    </View>
  );

  const renderRecording = () => (
    <View style={styles.body}>
      <Card mode="elevated" style={{ backgroundColor: theme.colors.errorContainer }}>
        <Card.Content style={styles.recordingCard}>
          <Avatar.Icon
            icon="record-circle"
            size={64}
            style={{ backgroundColor: theme.colors.error }}
            color={theme.colors.onError}
          />
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.onErrorContainer, textAlign: 'center' }}
          >
            “{SAMPLE_PROMPTS[activeIndex]}”
          </Text>
          <Waveform levels={levels} height={64} />
          <CountdownTimer
            durationSeconds={Math.floor(MAX_RECORDING_MS / 1000)}
            onComplete={() => {
              void handleStopRecording();
            }}
            isRunning
          />
        </Card.Content>
      </Card>
      <Button
        mode="contained"
        icon="stop"
        onPress={() => {
          void handleStopRecording();
        }}
        contentStyle={{ minHeight: 56 }}
      >
        Stop & save sample
      </Button>
    </View>
  );

  const renderReview = () => (
    <View style={styles.body}>
      <Card mode="contained" style={{ backgroundColor: theme.custom.successContainer }}>
        <Card.Title
          title={`Sample ${activeIndex + 1} saved`}
          subtitle={`${sampleUris.length} of ${SAMPLE_PROMPTS.length} collected`}
          left={(props) => (
            <Avatar.Icon
              {...props}
              icon="check-circle"
              style={{ backgroundColor: theme.custom.success }}
              color={theme.custom.onSuccess}
            />
          )}
        />
      </Card>

      <View style={styles.reviewActions}>
        <Button mode="outlined" icon="refresh" onPress={handleRetakeSample}>
          Re-record
        </Button>
        <Button mode="contained" icon="arrow-right" onPress={handleAcceptSample}>
          {activeIndex + 1 < SAMPLE_PROMPTS.length ? 'Next sample' : 'Create voice clone'}
        </Button>
      </View>
    </View>
  );

  const renderUploading = () => (
    <View style={styles.body}>
      <Card mode="contained">
        <Card.Content style={{ alignItems: 'center', gap: Spacing.sm }}>
          <Avatar.Icon
            icon="auto-fix"
            size={64}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            color={theme.colors.onPrimaryContainer}
          />
          <Text variant="titleMedium">Creating your voice…</Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            Uploading {sampleUris.length} samples to ElevenLabs. This can take a minute.
          </Text>
          <ProgressBar indeterminate style={styles.progress} />
        </Card.Content>
      </Card>
    </View>
  );

  const renderDone = () => (
    <View style={styles.body}>
      <Card mode="contained" style={{ backgroundColor: theme.custom.successContainer }}>
        <Card.Title
          title="Your voice is ready"
          subtitle="AphaSay will now read in your voice."
          left={(props) => (
            <Avatar.Icon
              {...props}
              icon="account-voice"
              style={{ backgroundColor: theme.custom.success }}
              color={theme.custom.onSuccess}
            />
          )}
        />
      </Card>
      <Button
        mode="text"
        icon="refresh"
        onPress={() => {
          setSampleUris([]);
          setActiveIndex(0);
          setErrorMsg(null);
          setPhase('intro');
        }}
      >
        Record a new clone
      </Button>
    </View>
  );

  const renderError = () => (
    <View style={styles.body}>
      <Card mode="contained" style={{ backgroundColor: theme.colors.errorContainer }}>
        <Card.Title
          title="Couldn't create the voice clone"
          titleStyle={{ color: theme.colors.onErrorContainer }}
          left={(props) => (
            <Avatar.Icon
              {...props}
              icon="alert"
              style={{ backgroundColor: theme.colors.error }}
              color={theme.colors.onError}
            />
          )}
        />
        <Card.Content>
          <Text variant="bodyMedium" style={{ color: theme.colors.onErrorContainer }}>
            {errorMsg ?? 'Unknown error'}
          </Text>
          {subscription && !subscription.canCloneVoices && (
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onErrorContainer, marginTop: Spacing.sm }}
            >
              Your ElevenLabs plan tier is “{subscription.tier}”. Instant Voice Cloning needs a
              Creator plan or higher.
            </Text>
          )}
        </Card.Content>
      </Card>
      <Button mode="contained" icon="refresh" onPress={() => void submitClone()}>
        Try uploading again
      </Button>
      <Button
        mode="outlined"
        icon="microphone"
        onPress={() => {
          setSampleUris([]);
          setActiveIndex(0);
          setErrorMsg(null);
          setPhase('intro');
        }}
      >
        Re-record samples
      </Button>
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Avatar.Icon
          icon="microphone-settings"
          size={80}
          style={{ backgroundColor: theme.colors.primaryContainer }}
          color={theme.colors.onPrimaryContainer}
        />
        <Text variant="headlineLarge" accessibilityRole="header" style={styles.title}>
          Voice Clone
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Record {SAMPLE_PROMPTS.length} short samples — ElevenLabs builds a voice that sounds like you.
        </Text>
        {status === VoiceCloneStatus.Ready && (
          <Chip
            icon="check-circle"
            compact
            style={{ backgroundColor: theme.custom.successContainer, marginTop: Spacing.sm }}
            textStyle={{ color: theme.custom.onSuccessContainer }}
          >
            Voice ready
          </Chip>
        )}
      </View>

      <Card mode="contained">
        <List.Subheader>How it works</List.Subheader>
        <List.Item
          title="Record samples"
          description={`Read ${SAMPLE_PROMPTS.length} short prompts aloud`}
          left={(props) => <List.Icon {...props} icon="microphone-outline" />}
        />
        <List.Item
          title="AI cloning"
          description="ElevenLabs builds a voice clone from your samples"
          left={(props) => <List.Icon {...props} icon="auto-fix" />}
        />
        <List.Item
          title="Speak in your voice"
          description="AphaSay reads reconstructed messages in your voice"
          left={(props) => <List.Icon {...props} icon="account-voice" />}
        />
      </Card>

      {phase === 'intro' && renderIntro()}
      {phase === 'recording' && renderRecording()}
      {phase === 'review' && renderReview()}
      {phase === 'uploading' && renderUploading()}
      {phase === 'done' && renderDone()}
      {phase === 'error' && renderError()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.md },
  header: { alignItems: 'center', paddingVertical: Spacing.lg },
  title: { marginTop: Spacing.md },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  body: { gap: Spacing.md },
  progress: { height: 8, borderRadius: 4 },
  recordingCard: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
  reviewActions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end' },
});
