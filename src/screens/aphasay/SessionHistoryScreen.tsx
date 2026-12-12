import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Card, Avatar } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { useSessionStore } from '../../stores/useSessionStore';
import { formatDate, formatTime } from '../../utils/formatters';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'SessionHistory'>;

export function SessionHistoryScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const sessions = useSessionStore((s) => s.sessions);

  if (sessions.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.colors.background }]}>
        <Avatar.Icon
          icon="inbox-outline"
          size={80}
          style={{ backgroundColor: theme.colors.secondaryContainer }}
          color={theme.colors.onSecondaryContainer}
        />
        <Text accessibilityRole="header" variant="headlineSmall" style={{ marginTop: Spacing.md }}>
          No sessions yet
        </Text>
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: Spacing.xs }}
        >
          Saved conversations will appear here.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
      data={sessions}
      keyExtractor={(item) => item.id}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      renderItem={({ item }) => (
        <Card mode="elevated" accessibilityRole="button" onPress={() => navigation.navigate('SessionDetail', { session: item })}>
          <Card.Title
            title={item.reconstructedText || 'No suggested message'}
            titleNumberOfLines={3}
            subtitleNumberOfLines={0}
            subtitle={`${formatDate(item.timestamp)} at ${formatTime(item.timestamp)}`}
            left={(props) => <Avatar.Icon {...props} icon="message-text-outline" />}
          />
          <Card.Content>
            <ConfidenceBadge tier={item.confidenceTier} confidence={item.confidence} />
          </Card.Content>
        </Card>
      )}
    />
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
    padding: Spacing.lg,
  },
});
