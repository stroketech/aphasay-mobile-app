import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { Shadow } from '../../theme/shadows';
import * as Haptics from '../../services/device/haptics';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export function PrimaryButton({ title, onPress, disabled, loading, style }: PrimaryButtonProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.impactMedium();
    onPress();
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: colors.primary },
        Shadow.card,
        disabled && { opacity: 0.5 },
        style,
      ]}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={[Typography.bodyText, styles.text]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: CornerRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
