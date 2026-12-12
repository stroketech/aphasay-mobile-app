import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CornerRadius, Spacing, useAppTheme } from '../../theme';

interface ActionProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}

export function SetupAction({ label, onPress, disabled = false, secondary }: ActionProps) {
  const { colors } = useAppTheme();
  const backgroundColor = disabled
    ? colors.surfaceVariant
    : secondary
      ? colors.surface
      : colors.primary;
  const color = disabled ? colors.onSurfaceVariant : secondary ? colors.primary : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor,
          borderColor: secondary ? colors.primary : backgroundColor,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text variant="titleMedium" style={{ color, textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}

interface PageProps extends ActionProps {
  children: React.ReactNode;
  onBack?: () => void;
}

// Keep actions near the thumb on tall screens and in the scroll order on short ones.
export function SetupPage({ children, onBack, ...action }: PageProps) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {children}
        <View style={styles.footer}>
          <SetupAction {...action} />
          {onBack && <SetupAction label="Back" onPress={onBack} secondary />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: Spacing.lg, width: '100%', maxWidth: 620, alignSelf: 'center' },
  footer: { marginTop: 'auto', paddingTop: Spacing.lg, gap: Spacing.sm },
  action: {
    minHeight: 56,
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: CornerRadius.lg,
  },
});
