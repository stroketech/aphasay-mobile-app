import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useTriageStore } from '../../stores/useTriageStore';
import {
  getCameraStatus,
  getMicrophoneStatus,
  requestCamera,
  requestMicrophone,
  PermissionStatus,
} from '../../services/device/permissions';

interface PermissionRow {
  label: string;
  status: PermissionStatus;
  request: () => Promise<void>;
}

export function PermissionCheckScreen() {
  const theme = useAppTheme();
  const setStep = useTriageStore((s) => s.setStep);

  const [cameraStatus, setCameraStatus] = useState<PermissionStatus>('undetermined');
  const [micStatus, setMicStatus] = useState<PermissionStatus>('undetermined');

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const cam = await getCameraStatus();
    const mic = await getMicrophoneStatus();
    setCameraStatus(cam);
    setMicStatus(mic);
    if (cam === 'granted' && mic === 'granted') {
      setStep('face');
    }
  };

  const handleRequestCamera = async () => {
    const granted = await requestCamera();
    setCameraStatus(granted ? 'granted' : 'denied');
    if (granted && micStatus === 'granted') setStep('face');
  };

  const handleRequestMic = async () => {
    const granted = await requestMicrophone();
    setMicStatus(granted ? 'granted' : 'denied');
    if (granted && cameraStatus === 'granted') setStep('face');
  };

  const rows: PermissionRow[] = [
    { label: 'Camera', status: cameraStatus, request: handleRequestCamera },
    { label: 'Microphone', status: micStatus, request: handleRequestMic },
  ];

  const allGranted = cameraStatus === 'granted' && micStatus === 'granted';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Avatar.Icon
          icon="shield-lock-outline"
          size={80}
          style={{ backgroundColor: theme.colors.primaryContainer }}
          color={theme.colors.onPrimaryContainer}
        />
        <Text accessibilityRole="header" variant="headlineSmall" style={styles.title}>
          Camera and microphone
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          The camera checks face and arm movement. The speech check can send recorded audio to OpenAI to turn it into text.
        </Text>
      </View>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View key={row.label} style={styles.permission}>
            <Text variant="titleMedium" accessibilityRole="header">{row.label}</Text>
            {row.status !== 'undetermined' && (
              <Text variant="bodyLarge" accessibilityLiveRegion="polite">
                {row.label} {row.status === 'granted' ? 'allowed' : 'not allowed'}
              </Text>
            )}
            {row.status !== 'granted' && (
              <Button mode="outlined" contentStyle={{ minHeight: 52 }} onPress={row.request}>
                {row.label === 'Camera' ? 'Allow camera' : 'Allow microphone'}
              </Button>
            )}
          </View>
        ))}
      </View>

      <Button
        mode="contained"
        icon={allGranted ? 'arrow-right' : 'alert'}
        onPress={() => setStep('face')}
        style={{ marginTop: Spacing.xl }}
        contentStyle={{ minHeight: 52 }}
      >
        {allGranted ? 'Continue' : 'Continue without access'}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingTop: Spacing.xl },
  header: { alignItems: 'center' },
  title: { marginTop: Spacing.md },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  rows: { marginTop: Spacing.xl, gap: Spacing.xs },
  permission: { gap: Spacing.sm, marginBottom: Spacing.md },
});
