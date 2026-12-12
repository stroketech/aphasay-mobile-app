import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Card, List, Divider } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { formatDate, formatTime, formatDuration } from '../../utils/formatters';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'SessionDetail'>;

export function SessionDetailScreen({ route }: Props) {
  const theme = useAppTheme();
  const { session } = route.params;

  if (!session) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.colors.background }]}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Session not found
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Card mode="elevated">
        <Card.Content>
          <Text variant="headlineSmall" accessibilityRole="header">Suggested message</Text>
          <Text selectable variant="bodyLarge">{session.reconstructedText || 'No suggested message'}</Text>
          <View style={{ marginTop: Spacing.md }}>
            <ConfidenceBadge tier={session.confidenceTier} confidence={session.confidence} />
          </View>
        </Card.Content>
      </Card>

      <Card mode="contained" style={{ marginTop: Spacing.md }}>
        <List.Subheader>Words heard</List.Subheader>
        <Card.Content>
          <Text selectable variant="bodyLarge">{session.originalTranscription || 'No transcript'}</Text>
        </Card.Content>
      </Card>

      {session.alternatives.length > 0 && (
        <Card mode="contained" style={{ marginTop: Spacing.md }}>
          <List.Subheader>Other suggestions</List.Subheader>
          {session.alternatives.flatMap((alt, i) => [
            <List.Item
              key={`item-${i}`}
              title={alt}
              titleNumberOfLines={0}
              left={(props) => <List.Icon {...props} icon={`numeric-${i + 1}-circle-outline`} />}
            />,
            i < session.alternatives.length - 1 ? <Divider key={`div-${i}`} /> : null,
          ])}
        </Card>
      )}

      <Card mode="contained" style={{ marginTop: Spacing.md }}>
        <List.Subheader>Details</List.Subheader>
        <List.Item
          title="When"
          description={`${formatDate(session.timestamp)} at ${formatTime(session.timestamp)}`}
          left={(props) => <List.Icon {...props} icon="clock-outline" />}
        />
        <List.Item
          title="Duration"
          description={formatDuration(session.duration)}
          left={(props) => <List.Icon {...props} icon="timer-outline" />}
        />
        {session.errorTypes.length > 0 && (
          <List.Item
            title="Error types"
            descriptionNumberOfLines={0}
            description={session.errorTypes.join(', ')}
            left={(props) => <List.Icon {...props} icon="alert-outline" />}
          />
        )}
        {session.contextTags.length > 0 && (
          <List.Item
            title="Tags"
            descriptionNumberOfLines={0}
            description={session.contextTags.join(', ')}
            left={(props) => <List.Icon {...props} icon="tag-outline" />}
          />
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
