import { SetupAction, SetupPage } from './SetupPage';
import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../../theme';
import {
  getCameraStatus,
  getMicrophoneStatus,
  getLocationStatus,
  requestCamera,
  requestMicrophone,
  requestLocation,
  PermissionStatus,
} from '../../services/device/permissions';
import { OnboardingStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Permissions'>;

interface PermissionItem {
  key: 'camera' | 'microphone' | 'location';
  label: string;
  description: string;
  status: PermissionStatus;
  request: () => Promise<void>;
}

export function PermissionsScreen({ navigation }: Props) {
  const theme = useAppTheme();

  const [cam, setCam] = useState<PermissionStatus>('undetermined');
  const [mic, setMic] = useState<PermissionStatus>('undetermined');
  const [loc, setLoc] = useState<PermissionStatus>('undetermined');

  const refresh = useCallback(async () => {
    const [c, m, l] = await Promise.all([
      getCameraStatus(),
      getMicrophoneStatus(),
      getLocationStatus(),
    ]);
    setCam(c);
    setMic(m);
    setLoc(l);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCamera = async () => {
    const ok = await requestCamera();
    setCam(ok ? 'granted' : 'denied');
  };
  const handleMic = async () => {
    const ok = await requestMicrophone();
    setMic(ok ? 'granted' : 'denied');
  };
  const handleLocation = async () => {
    const ok = await requestLocation();
    setLoc(ok ? 'granted' : 'denied');
  };

  const items: PermissionItem[] = [
    {
      key: 'camera',
      label: 'Camera',
      description: 'Tracks movement in FAST and Selfie.',
      status: cam,
      request: handleCamera,
    },
    {
      key: 'microphone',
      label: 'Microphone',
      description: 'Speak and FAST can send recorded speech to OpenAI to turn it into text.',
      status: mic,
      request: handleMic,
    },
    {
      key: 'location',
      label: 'Location',
      description: 'Can show your location in the emergency call script.',
      status: loc,
      request: handleLocation,
    },
  ];

  return (
    <SetupPage
      label="Continue"
      onPress={() => navigation.navigate('ProfileSetup')}
      onBack={navigation.goBack}
    >
      <Text accessibilityRole="header" variant="headlineMedium">
        Device access
      </Text>
      <Text variant="bodyLarge" style={{ marginTop: Spacing.sm }}>
        You can continue without allowing access. Change access later in your phone settings.
      </Text>
      {items.map((item) => (
        <View key={item.key} style={[styles.group, { borderColor: theme.colors.outlineVariant }]}>
          <Text variant="titleLarge" accessibilityRole="header">
            {item.label}
          </Text>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
            {item.description}
          </Text>
          {item.status !== 'undetermined' && (
            <Text accessibilityLiveRegion="polite" variant="titleMedium">
              {item.label} {item.status === 'granted' ? 'allowed' : 'not allowed'}
            </Text>
          )}
          {item.status !== 'granted' && (
            <SetupAction secondary label={'Allow ' + item.key} onPress={item.request} />
          )}
        </View>
      ))}
    </SetupPage>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: Spacing.lg, paddingTop: Spacing.md, borderTopWidth: 1, gap: Spacing.sm },
});
