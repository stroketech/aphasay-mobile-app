import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { useSessionStore } from '../../stores/useSessionStore';
import { useProfileStore } from '../../stores/useProfileStore';

export function CaregiverDashboardScreen() {
  const { colors } = useTheme();
  const sessions = useSessionStore((s) => s.sessions);
  const profile = useProfileStore((s) => s.profile);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[Typography.pageTitle, { color: colors.text }]}>Caregiver Dashboard</Text>

      <ElevatedCard style={{ marginTop: Spacing.lg }}>
        <Text style={[Typography.cardTitle, { color: colors.text }]}>Patient</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: 4 }]}>
          {profile?.name ?? 'No profile set up'}
        </Text>
        {profile?.aphasiaType && (
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            Type: {profile.aphasiaType} | Severity: {profile.severity ?? 'Not set'}
          </Text>
        )}
      </ElevatedCard>

      <ElevatedCard style={{ marginTop: Spacing.md }}>
        <Text style={[Typography.cardTitle, { color: colors.text }]}>Activity</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: 4 }]}>
          {sessions.length} total sessions
        </Text>
      </ElevatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
});
