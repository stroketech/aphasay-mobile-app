import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { FlatCard } from '../../components/cards/FlatCard';
import { Waveform } from '../../components/feedback/Waveform';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { useTalkStore } from '../../stores/useTalkStore';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'Talk'>;

export function TalkScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const {
    viewState,
    waveformLevels,
    reconstruction,
    confidenceTier,
    errorMessage,
    setViewState,
    reset,
  } = useTalkStore();

  const renderIdle = () => (
    <View style={styles.centered}>
      <Text style={{ fontSize: 72, marginBottom: Spacing.lg }}>🎤</Text>
      <Text style={[Typography.sectionTitle, { color: colors.text, textAlign: 'center' }]}>
        Tap to start speaking
      </Text>
      <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
        Speak naturally — AphaSay will help reconstruct your message
      </Text>
      <PrimaryButton title="Start Recording" onPress={() => setViewState('recording')} style={{ marginTop: Spacing.xl, width: '100%' }} />
    </View>
  );

  const renderRecording = () => (
    <View style={styles.centered}>
      <Text style={{ fontSize: 72, marginBottom: Spacing.md }}>🔴</Text>
      <Waveform levels={waveformLevels} height={80} />
      <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.md }]}>
        Listening...
      </Text>
      <SecondaryButton title="Stop" onPress={() => setViewState('processing')} style={{ marginTop: Spacing.xl, width: '100%' }} />
    </View>
  );

  const renderProcessing = () => (
    <View style={styles.centered}>
      <Text style={{ fontSize: 56 }}>⏳</Text>
      <Text style={[Typography.sectionTitle, { color: colors.text, marginTop: Spacing.md }]}>
        Processing...
      </Text>
      <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.xs }]}>
        Reconstructing your message
      </Text>
    </View>
  );

  const renderResult = () => (
    <ScrollView contentContainerStyle={styles.resultContent}>
      <ElevatedCard>
        <Text style={[Typography.largeBody, { color: colors.text, textAlign: 'center' }]}>
          {reconstruction?.primaryReconstruction}
        </Text>
        {confidenceTier && (
          <View style={{ marginTop: Spacing.sm, alignItems: 'center' }}>
            <ConfidenceBadge tier={confidenceTier} confidence={reconstruction?.confidence ?? 0} />
          </View>
        )}
      </ElevatedCard>

      {(reconstruction?.alternatives?.length ?? 0) > 0 && (
        <View style={{ marginTop: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.textSecondary, marginBottom: Spacing.xs }]}>
            Alternatives:
          </Text>
          {reconstruction!.alternatives.map((alt: string, i: number) => (
            <FlatCard key={i} style={{ marginBottom: Spacing.xs }}>
              <Text style={[Typography.bodyText, { color: colors.text }]}>{alt}</Text>
            </FlatCard>
          ))}
        </View>
      )}

      <View style={styles.resultActions}>
        <PrimaryButton title="Speak This" onPress={() => {}} />
        <SecondaryButton title="Try Again" onPress={reset} style={{ marginTop: Spacing.sm }} />
      </View>
    </ScrollView>
  );

  const renderError = () => (
    <View style={styles.centered}>
      <Text style={{ fontSize: 56 }}>⚠️</Text>
      <Text style={[Typography.sectionTitle, { color: colors.emergency, marginTop: Spacing.md }]}>
        Something went wrong
      </Text>
      <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
        {errorMessage}
      </Text>
      <PrimaryButton title="Try Again" onPress={reset} style={{ marginTop: Spacing.xl }} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {viewState === 'idle' && renderIdle()}
      {viewState === 'recording' && renderRecording()}
      {viewState === 'processing' && renderProcessing()}
      {viewState === 'result' && renderResult()}
      {viewState === 'error' && renderError()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.lg,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultContent: {
    paddingBottom: Spacing.xxl,
  },
  resultActions: {
    marginTop: Spacing.lg,
  },
});
