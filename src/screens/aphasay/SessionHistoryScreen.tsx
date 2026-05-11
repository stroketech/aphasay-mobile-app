import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { ConfidenceBadge } from '../../components/feedback/ConfidenceBadge';
import { useSessionStore } from '../../stores/useSessionStore';
import { formatDate, formatTime } from '../../utils/formatters';
import { AphaSayStackParamList } from '../../types/navigation';
import { TouchableOpacity } from 'react-native';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'SessionHistory'>;

export function SessionHistoryScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const sessions = useSessionStore((s) => s.sessions);

  if (sessions.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.background }]}>
        <Text style={{ fontSize: 56 }}>📭</Text>
        <Text style={[Typography.sectionTitle, { color: colors.text, marginTop: Spacing.md }]}>
          No sessions yet
        </Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center' }]}>
          Your conversation history will appear here
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      data={sessions}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <TouchableOpacity onPress={() => navigation.navigate('SessionDetail', { session: item })}>
          <ElevatedCard style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.cardTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.reconstructedText || 'No reconstruction'}
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {formatDate(item.timestamp)} at {formatTime(item.timestamp)}
                </Text>
              </View>
              <ConfidenceBadge tier={item.confidenceTier} confidence={item.confidence} />
            </View>
          </ElevatedCard>
        </TouchableOpacity>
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
  card: {
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
