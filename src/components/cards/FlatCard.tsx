import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';

interface FlatCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function FlatCard({ children, style }: FlatCardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.backgroundTint },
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
