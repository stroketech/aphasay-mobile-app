import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Avatar } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useSessionStore } from '../../stores/useSessionStore';

export function ProgressDashboardScreen() {
  const theme = useAppTheme();
  const sessions = useSessionStore((s) => s.sessions);

  // Compute recents from sessions instead of calling getRecentSessions() as a
  // zustand selector — that returns a fresh array each call and causes an
  // infinite render loop.
  const recentSessions = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    return sessions.filter((s) => new Date(s.timestamp) >= cutoff);
  }, [sessions]);

  const avgConfidence =
    recentSessions.length > 0
      ? recentSessions.reduce((sum, s) => sum + s.confidence, 0) / recentSessions.length
      : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text variant="headlineLarge">Progress</Text>

      <View style={styles.grid}>
        <Card mode="elevated" style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <Avatar.Icon
              icon="counter"
              size={48}
              style={{ backgroundColor: theme.colors.primaryContainer }}
              color={theme.colors.onPrimaryContainer}
            />
            <Text variant="displaySmall" style={{ color: theme.colors.primary }}>
              {sessions.length}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Total Sessions
            </Text>
          </Card.Content>
        </Card>
        <Card mode="elevated" style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <Avatar.Icon
              icon="chart-line"
              size={48}
              style={{ backgroundColor: theme.colors.secondaryContainer }}
              color={theme.colors.onSecondaryContainer}
            />
            <Text variant="displaySmall" style={{ color: theme.colors.primary }}>
              {Math.round(avgConfidence * 100)}%
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Avg Confidence
            </Text>
          </Card.Content>
        </Card>
      </View>

      <Card mode="contained" style={{ marginTop: Spacing.md }}>
        <Card.Title
          title="This Week"
          subtitle={`${recentSessions.length} sessions in the last 7 days`}
          left={(props) => <Avatar.Icon {...props} icon="calendar-week" />}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.md },
  grid: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  statCard: { flex: 1 },
  statCardContent: { alignItems: 'center', gap: Spacing.xs },
});
