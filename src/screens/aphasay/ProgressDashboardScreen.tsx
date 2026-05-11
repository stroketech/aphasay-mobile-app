import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { useSessionStore } from '../../stores/useSessionStore';

export function ProgressDashboardScreen() {
  const { colors } = useTheme();
  const sessions = useSessionStore((s) => s.sessions);
  const recentSessions = useSessionStore((s) => s.getRecentSessions(7));

  const avgConfidence = recentSessions.length > 0
    ? recentSessions.reduce((sum, s) => sum + s.confidence, 0) / recentSessions.length
    : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[Typography.pageTitle, { color: colors.text }]}>Progress</Text>

      <View style={styles.grid}>
        <ElevatedCard style={styles.statCard}>
          <Text style={[Typography.largeTitle, { color: colors.primary }]}>{sessions.length}</Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Total Sessions</Text>
        </ElevatedCard>
        <ElevatedCard style={styles.statCard}>
          <Text style={[Typography.largeTitle, { color: colors.primary }]}>
            {Math.round(avgConfidence * 100)}%
          </Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Avg Confidence</Text>
        </ElevatedCard>
      </View>

      <ElevatedCard style={{ marginTop: Spacing.md }}>
        <Text style={[Typography.cardTitle, { color: colors.text }]}>This Week</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.xs }]}>
          {recentSessions.length} sessions in the last 7 days
        </Text>
      </ElevatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  grid: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  statCard: { flex: 1, alignItems: 'center' },
});
