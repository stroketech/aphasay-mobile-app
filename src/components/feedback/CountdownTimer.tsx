import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { Typography } from '../../theme/typography';

interface CountdownTimerProps {
  durationSeconds: number;
  onComplete: () => void;
  isRunning: boolean;
}

export function CountdownTimer({ durationSeconds, onComplete, isRunning }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const { colors } = useTheme();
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
          // Defer onComplete to avoid setState-during-render
          setTimeout(() => onCompleteRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const progress = remaining / durationSeconds;
  const color = progress > 0.5 ? colors.success : progress > 0.2 ? colors.warning : colors.emergency;

  return (
    <View style={styles.container}>
      <Text style={[Typography.largeTitle, { color }]}>{remaining}</Text>
      <Text style={[Typography.caption, { color: colors.textSecondary }]}>seconds remaining</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
