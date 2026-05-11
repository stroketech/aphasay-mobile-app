import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { Shadow } from '../../theme/shadows';
import * as Haptics from '../../services/device/haptics';

interface EmergencyButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export function EmergencyButton({ title, onPress, disabled, style }: EmergencyButtonProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.impactHeavy();
    onPress();
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: colors.emergency },
        Shadow.elevated,
        disabled && { opacity: 0.5 },
        style,
      ]}
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text style={[Typography.sectionTitle, styles.text]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 60,
    borderRadius: CornerRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
