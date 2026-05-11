import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { DisclaimerCopy } from '../../config/constants';
import { useAppStore } from '../../stores/useAppStore';

export function DisclaimerScreen() {
  const { colors } = useTheme();
  const acknowledgeDisclaimer = useAppStore((s) => s.acknowledgeDisclaimer);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.icon}>⚠️</Text>
          <Text style={[Typography.pageTitle, { color: colors.caution }]}>
            {DisclaimerCopy.title}
          </Text>
        </View>

        <View style={[styles.body, { backgroundColor: colors.backgroundTint }]}>
          <Text style={[Typography.bodyText, { color: colors.text, lineHeight: 24 }]}>
            {DisclaimerCopy.body}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          title={DisclaimerCopy.acknowledgeButton}
          onPress={acknowledgeDisclaimer}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  icon: {
    fontSize: 56,
    marginBottom: Spacing.md,
  },
  body: {
    borderRadius: CornerRadius.lg,
    padding: Spacing.md,
  },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});
