import React from 'react';
import { ViewStyle, StyleSheet } from 'react-native';
import { Card } from 'react-native-paper';
import { Spacing } from '../../theme/spacing';

interface ElevatedCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export function ElevatedCard({ children, style, onPress }: ElevatedCardProps) {
  return (
    <Card mode="elevated" style={style} onPress={onPress}>
      <Card.Content style={styles.content}>{children}</Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingVertical: Spacing.md,
  },
});
