import React from 'react';
import { ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';
import * as Haptics from '../../services/device/haptics';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  icon?: string;
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  style,
  icon,
}: PrimaryButtonProps) {
  const handlePress = () => {
    Haptics.impactMedium();
    onPress();
  };

  return (
    <Button
      mode="contained"
      onPress={handlePress}
      disabled={disabled}
      loading={loading}
      icon={icon}
      style={style}
      contentStyle={{ height: 52 }}
      labelStyle={{ fontSize: 16, fontWeight: '500' }}
    >
      {title}
    </Button>
  );
}
