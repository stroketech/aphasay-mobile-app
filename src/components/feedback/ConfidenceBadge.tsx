import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { CornerRadius, Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ConfidenceTier } from '../../types/models';

interface ConfidenceBadgeProps {
  tier: ConfidenceTier;
  confidence: number;
}

export function ConfidenceBadge({ tier, confidence }: ConfidenceBadgeProps) {
  const { colors } = useTheme();

  const tierConfig = {
    [ConfidenceTier.High]: { label: 'High Confidence', color: colors.success },
    [ConfidenceTier.Medium]: { label: 'Medium Confidence', color: colors.warning },
    [ConfidenceTier.Low]: { label: 'Low Confidence', color: colors.emergency },
  };

  const { label, color } = tierConfig[tier];

  return (
    <View style={[styles.badge, { backgroundColor: color + '20' }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[Typography.caption, { color }]}>
        {label} ({Math.round(confidence * 100)}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: CornerRadius.xl,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
});
