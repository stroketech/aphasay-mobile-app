import React from 'react';
import { ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';

interface TextButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
}

export function TextButton({ title, onPress, disabled, style, icon }: TextButtonProps) {
  return (
    <Button mode="text" onPress={onPress} disabled={disabled} icon={icon} style={style}>
      {title}
    </Button>
  );
}
