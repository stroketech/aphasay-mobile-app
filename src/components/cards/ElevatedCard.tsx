import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Shadow } from '../../theme/shadows';

interface ElevatedCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function ElevatedCard({ children, style }: ElevatedCardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceBackground },
        Shadow.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: CornerRadius.lg,
    padding: Spacing.md,
  },
});
