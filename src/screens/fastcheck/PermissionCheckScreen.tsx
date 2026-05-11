import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { TextButton } from '../../components/buttons/TextButton';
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
  icon: string;
  status: PermissionStatus;
  request: () => Promise<void>;
}

export function PermissionCheckScreen() {
  const { colors } = useTheme();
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
    { label: 'Camera', icon: '📷', status: cameraStatus, request: handleRequestCamera },
    { label: 'Microphone', icon: '🎤', status: micStatus, request: handleRequestMic },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.icon}>🔐</Text>
        <Text style={[Typography.sectionTitle, { color: colors.text }]}>Permissions Needed</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          The FAST Check needs camera and microphone access. All processing happens on your device.
        </Text>
      </View>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.rowIcon}>{row.icon}</Text>
            <Text style={[Typography.bodyText, { color: colors.text, flex: 1 }]}>{row.label}</Text>
            {row.status === 'granted' ? (
              <Text style={{ color: colors.success, fontSize: 20 }}>✓</Text>
            ) : (
              <TextButton title="Allow" onPress={row.request} />
            )}
          </View>
        ))}
      </View>

      <PrimaryButton
        title={cameraStatus === 'granted' && micStatus === 'granted' ? 'Continue' : 'Continue Anyway'}
        onPress={() => setStep('face')}
        style={{ marginTop: Spacing.xl }}
      />
      <Text style={[Typography.caption, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm }]}>
        You can also upload photos if camera access is denied.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  header: {
    alignItems: 'center',
  },
  icon: {
    fontSize: 48,
    marginBottom: Spacing.sm,
  },
  rows: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rowIcon: {
    fontSize: 28,
  },
});
