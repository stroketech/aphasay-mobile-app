import React from 'react';
import { View } from 'react-native';
import { Text, Avatar } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../../theme';
import { OnboardingStackParamList } from '../../types/navigation';
import { SetupPage } from './SetupPage';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Welcome'>;

const features = [
  { icon: 'message-text', title: 'Speak', body: 'Choose a card. Tap Speak to hear it aloud.' },
  {
    icon: 'heart-pulse',
    title: 'In an emergency',
    body: 'Call your local emergency number right away if you suspect a stroke. Do not wait for an app check.',
  },
  { icon: 'face-recognition', title: 'Selfie', body: 'Use the camera to practice face movements.' },
];

export function WelcomeScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  return (
    <SetupPage label="Get started" onPress={() => navigation.navigate('RoleSelect')}>
      <Text accessibilityRole="header" variant="headlineMedium">
        Welcome to AphaSay
      </Text>
      {features.map(({ icon, title, body }) => (
        <View key={title} style={{ marginTop: Spacing.xl, flexDirection: 'row', gap: Spacing.md }}>
          <Avatar.Icon
            accessible={false}
            icon={icon}
            size={44}
            style={{ backgroundColor: colors.primaryContainer }}
            color={colors.onPrimaryContainer}
          />
          <View style={{ flex: 1 }}>
            <Text variant="titleLarge">{title}</Text>
            <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
              {body}
            </Text>
          </View>
        </View>
      ))}
    </SetupPage>
  );
}
