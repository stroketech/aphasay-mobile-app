import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Avatar, List, Button, IconButton } from 'react-native-paper';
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
  icon: string;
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
      icon: 'camera-outline',
      label: 'Camera',
      description: 'Face tracking for FAST Check and Selfie exercises.',
      status: cam,
      request: handleCamera,
    },
    {
      key: 'microphone',
      icon: 'microphone-outline',
      label: 'Microphone',
      description: 'Record speech for AI-assisted communication.',
      status: mic,
      request: handleMic,
    },
    {
      key: 'location',
      icon: 'map-marker-outline',
      label: 'Location',
      description: 'Optional. Shared with emergency services if you call for help.',
      status: loc,
      request: handleLocation,
    },
  ];

  const requiredGranted = cam === 'granted' && mic === 'granted';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Avatar.Icon
            icon="shield-lock-outline"
            size={88}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            color={theme.colors.onPrimaryContainer}
          />
          <Text variant="headlineMedium" style={styles.title}>
            Permissions
          </Text>
          <Text
            variant="bodyLarge"
            style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            All processing happens on your device. You can change these later in Settings.
          </Text>
        </View>

        <View style={styles.list}>
          {items.map((it) => (
            <List.Item
              key={it.key}
              title={it.label}
              description={it.description}
              titleStyle={{ fontWeight: '600' }}
              left={(props) => <List.Icon {...props} icon={it.icon} />}
              right={() =>
                it.status === 'granted' ? (
                  <IconButton
                    icon="check-circle"
                    iconColor={theme.custom.success}
                    size={24}
                  />
                ) : (
                  <Button mode="text" onPress={it.request}>
                    Allow
                  </Button>
                )
              }
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="arrow-right"
          onPress={() => navigation.navigate('ProfileSetup')}
          contentStyle={{ height: 52, flexDirection: 'row-reverse' }}
        >
          {requiredGranted ? 'Continue' : 'Continue without'}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: Spacing.lg, paddingTop: Spacing.xxl },
  header: { alignItems: 'center' },
  title: { marginTop: Spacing.md },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center', lineHeight: 24 },
  list: { marginTop: Spacing.xl, gap: Spacing.xs },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});
