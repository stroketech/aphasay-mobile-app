import React from 'react';
import { ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
}

export function SecondaryButton({ title, onPress, disabled, style, icon }: SecondaryButtonProps) {
  return (
    <Button
      mode="outlined"
      onPress={onPress}
      disabled={disabled}
      icon={icon}
      style={style}
      contentStyle={{ height: 52 }}
      labelStyle={{ fontSize: 16, fontWeight: '500' }}
    >
      {title}
    </Button>
  );
}
