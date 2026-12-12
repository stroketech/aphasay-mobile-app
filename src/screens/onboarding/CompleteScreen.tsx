import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
export function CompleteScreen() {
  const theme = useAppTheme();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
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
          Open Speak and choose Quick Phrases to try a greeting.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="arrow-right"
          onPress={completeOnboarding}
          contentStyle={{ minHeight: 52, flexDirection: 'row-reverse' }}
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
    flexGrow: 1,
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
