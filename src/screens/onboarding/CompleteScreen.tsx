import React from 'react';
import { View } from 'react-native';
import { Text, Avatar } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
import { SetupPage } from './SetupPage';

export function CompleteScreen() {
  const { custom } = useAppTheme();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  return (
    <SetupPage label="Open AphaSay" onPress={completeOnboarding}>
      <View
        style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md }}
      >
        <Avatar.Icon
          accessible={false}
          icon="check-circle-outline"
          size={88}
          style={{ backgroundColor: custom.successContainer }}
          color={custom.onSuccessContainer}
        />
        <Text variant="headlineMedium" accessibilityRole="header">
          Setup complete
        </Text>
        <Text variant="bodyLarge">Tap Speak to start a conversation.</Text>
      </View>
    </SetupPage>
  );
}
