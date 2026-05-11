import React from 'react';
import { Chip } from 'react-native-paper';
import { useAppTheme } from '../../theme';
import { ConfidenceTier } from '../../types/models';

interface ConfidenceBadgeProps {
  tier: ConfidenceTier;
  confidence: number;
}

export function ConfidenceBadge({ tier, confidence }: ConfidenceBadgeProps) {
  const theme = useAppTheme();

  const tierConfig = {
    [ConfidenceTier.High]: {
      label: 'High Confidence',
      icon: 'shield-check',
      bg: theme.custom.successContainer,
      fg: theme.custom.onSuccessContainer,
    },
    [ConfidenceTier.Medium]: {
      label: 'Medium Confidence',
      icon: 'shield-half-full',
      bg: theme.custom.warningContainer,
      fg: theme.custom.onWarningContainer,
    },
    [ConfidenceTier.Low]: {
      label: 'Low Confidence',
      icon: 'shield-alert',
      bg: theme.colors.errorContainer,
      fg: theme.colors.onErrorContainer,
    },
  };

  const { label, icon, bg, fg } = tierConfig[tier];

  return (
    <Chip
      icon={icon}
      style={{ backgroundColor: bg, alignSelf: 'flex-start' }}
      textStyle={{ color: fg }}
      compact
    >
      {`${label} (${Math.round(confidence * 100)}%)`}
    </Chip>
  );
}
