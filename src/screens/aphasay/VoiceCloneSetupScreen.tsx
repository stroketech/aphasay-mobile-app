import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';

export function VoiceCloneSetupScreen() {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={{ fontSize: 56 }}>🎤</Text>
        <Text style={[Typography.pageTitle, { color: colors.text }]}>Voice Clone</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          Record voice samples to create a personalized voice clone using ElevenLabs
        </Text>
      </View>

      <ElevatedCard style={{ marginTop: Spacing.lg }}>
        <Text style={[Typography.cardTitle, { color: colors.text }]}>How it works</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.xs, lineHeight: 22 }]}>
          1. Record 3-5 voice samples{'\n'}
          2. We'll create a voice clone using AI{'\n'}
          3. AphaSay will speak in your voice
        </Text>
      </ElevatedCard>

      <PrimaryButton title="Start Recording Samples" onPress={() => {}} style={{ marginTop: Spacing.lg }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: { alignItems: 'center', paddingVertical: Spacing.lg },
});
