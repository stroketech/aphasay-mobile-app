import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { FlatCard } from '../../components/cards/FlatCard';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { formatDate, formatTime, formatDuration } from '../../utils/formatters';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'SessionDetail'>;

export function SessionDetailScreen({ route }: Props) {
  const { colors } = useTheme();
  const { session } = route.params;

  if (!session) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.background }]}>
        <Text style={[Typography.bodyText, { color: colors.textSecondary }]}>Session not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <ElevatedCard>
        <Text style={[Typography.largeBody, { color: colors.text }]}>{session.reconstructedText}</Text>
        <View style={{ marginTop: Spacing.sm }}>
          <ConfidenceBadge tier={session.confidenceTier} confidence={session.confidence} />
        </View>
      </ElevatedCard>

      <FlatCard style={{ marginTop: Spacing.md }}>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>Original transcription</Text>
        <Text style={[Typography.bodyText, { color: colors.text, marginTop: 4 }]}>
          {session.originalTranscription || 'N/A'}
        </Text>
      </FlatCard>

      {session.alternatives.length > 0 && (
        <FlatCard style={{ marginTop: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.textSecondary, marginBottom: Spacing.xs }]}>
            Alternatives
          </Text>
          {session.alternatives.map((alt, i) => (
            <Text key={i} style={[Typography.bodyText, { color: colors.text, marginTop: 4 }]}>
              {i + 1}. {alt}
            </Text>
          ))}
        </FlatCard>
      )}

      <FlatCard style={{ marginTop: Spacing.md }}>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>Details</Text>
        <Text style={[Typography.bodyText, { color: colors.text, marginTop: 4 }]}>
          {formatDate(session.timestamp)} at {formatTime(session.timestamp)}
        </Text>
        <Text style={[Typography.bodyText, { color: colors.text }]}>
          Duration: {formatDuration(session.duration)}
        </Text>
        {session.errorTypes.length > 0 && (
          <Text style={[Typography.bodyText, { color: colors.text }]}>
            Error types: {session.errorTypes.join(', ')}
          </Text>
        )}
        {session.contextTags.length > 0 && (
          <Text style={[Typography.bodyText, { color: colors.text }]}>
            Tags: {session.contextTags.join(', ')}
          </Text>
        )}
      </FlatCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
