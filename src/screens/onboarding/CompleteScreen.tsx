import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { UserRole } from '../../types/models';

export function CompleteScreen() {
  const theme = useAppTheme();
  const role = useAppStore((s) => s.currentUserRole);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const profile = useProfileStore((s) => s.profile);

  const isCaregiver = role === UserRole.Caregiver;
  const greetingName = profile?.name ?? 'there';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Avatar.Icon
          icon="check-circle-outline"
          size={140}
          style={{ backgroundColor: theme.custom.successContainer }}
          color={theme.custom.onSuccessContainer}
        />
        <Text variant="headlineLarge" style={styles.title}>
          You're all set
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.body, { color: theme.colors.onSurfaceVariant }]}
        >
          {isCaregiver
            ? `${greetingName}'s profile is ready. Open the Speak tab to help them communicate, or FAST Check if something feels wrong.`
            : `Welcome, ${greetingName}. Tap Speak to start a conversation, or explore Selfie for daily practice.`}
        </Text>
      </View>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="arrow-right"
          onPress={completeOnboarding}
          contentStyle={{ height: 52, flexDirection: 'row-reverse' }}
        >
          Enter AphaSay
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  title: { marginTop: Spacing.xl, textAlign: 'center' },
  body: { marginTop: Spacing.md, textAlign: 'center', lineHeight: 26 },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});
