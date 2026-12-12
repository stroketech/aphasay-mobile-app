import React from 'react';
import { ViewStyle } from 'react-native';
import { Button, useTheme } from 'react-native-paper';
import * as Haptics from '../../services/device/haptics';

interface EmergencyButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
}

export function EmergencyButton({
  title,
  onPress,
  disabled,
  style,
  icon = 'alert-octagon',
}: EmergencyButtonProps) {
  const theme = useTheme();

  const handlePress = () => {
    Haptics.impactHeavy();
    onPress();
  };

  return (
    <Button
      mode="contained"
      onPress={handlePress}
      disabled={disabled}
      icon={icon}
      buttonColor={theme.colors.error}
      textColor={theme.colors.onError}
      style={style}
      contentStyle={{ minHeight: 60 }}
      labelStyle={{ fontSize: 18, fontWeight: '600' }}
    >
      {title}
    </Button>
  );
}
