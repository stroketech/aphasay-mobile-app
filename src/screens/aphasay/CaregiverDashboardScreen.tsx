import React from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { Text, Card, List } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useSessionStore } from '../../stores/useSessionStore';
import { useProfileStore } from '../../stores/useProfileStore';

export function CaregiverDashboardScreen() {
  const theme = useAppTheme();
  const sessions = useSessionStore((s) => s.sessions);
  const profile = useProfileStore((s) => s.profile);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text variant="headlineLarge" accessibilityRole="header">Caregiver overview</Text>

      <Card mode="contained">
        <List.Subheader>Patient</List.Subheader>
        <List.Item
          titleNumberOfLines={0}
          descriptionNumberOfLines={0}
          title={profile?.name ?? 'No profile set up'}
          description={
            profile?.aphasiaType
              ? `Type: ${profile.aphasiaType} · Severity: ${profile.severity ?? 'Not set'}`
              : undefined
          }
          left={(props) => <List.Icon {...props} icon="account-heart" />}
        />
      </Card>

      <Card mode="contained">
        <List.Subheader>Activity</List.Subheader>
        <List.Item
          title={`${sessions.length} saved conversation${sessions.length === 1 ? '' : 's'}`}
          left={(props) => <List.Icon {...props} icon="history" />}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.md },
});
