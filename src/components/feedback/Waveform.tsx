import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';

interface WaveformProps {
  levels: number[];
  barCount?: number;
  height?: number;
}

export function Waveform({ levels, barCount = 40, height = 60 }: WaveformProps) {
  const { colors } = useTheme();

  // Show the last N levels, pad with zeros if not enough
  const displayLevels = levels.slice(-barCount);
  while (displayLevels.length < barCount) {
    displayLevels.unshift(0);
  }

  return (
    <View style={[styles.container, { height }]}>
      {displayLevels.map((level, index) => {
        const barHeight = Math.max(2, level * height);
        return (
          <View
            key={index}
            style={[
              styles.bar,
              {
                height: barHeight,
                backgroundColor: colors.primary,
                opacity: 0.4 + level * 0.6,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
});
