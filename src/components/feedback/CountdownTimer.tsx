import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppTheme } from '../../theme';

interface CountdownTimerProps {
  durationSeconds: number;
  onComplete: () => void;
  isRunning: boolean;
}

export function CountdownTimer({ durationSeconds, onComplete, isRunning }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const theme = useAppTheme();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setRemaining(durationSeconds);
  }, [durationSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => onCompleteRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const progress = remaining / durationSeconds;
  const color =
    progress > 0.5
      ? theme.custom.success
      : progress > 0.2
      ? theme.custom.warning
      : theme.colors.error;

  return (
    <View style={styles.container}>
      <Text variant="displayLarge" style={{ color }}>
        {remaining}
      </Text>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        seconds remaining
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
