import React from 'react';
import { View, Text, StyleSheet, Linking } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { TextButton } from '../buttons/TextButton';

interface PermissionRequestProps {
  title: string;
  description: string;
  icon: string;
  onRequest: () => void;
  onSkip?: () => void;
}

export function PermissionRequest({
  title,
  description,
  icon,
  onRequest,
  onSkip,
}: PermissionRequestProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.backgroundTint }]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[Typography.sectionTitle, { color: colors.text, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text
        style={[
          Typography.bodyText,
          { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm },
        ]}
      >
        {description}
      </Text>
      <PrimaryButton title="Allow Access" onPress={onRequest} style={{ marginTop: Spacing.lg }} />
      {onSkip && (
        <TextButton title="Skip for now" onPress={onSkip} style={{ marginTop: Spacing.sm }} />
      )}
      <TextButton
        title="Open Settings"
        onPress={() => Linking.openSettings()}
        style={{ marginTop: Spacing.xs }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: CornerRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  icon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
});
