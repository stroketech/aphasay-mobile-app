import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Avatar, List, Button, IconButton } from 'react-native-paper';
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
  icon: string;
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
    { label: 'Camera', icon: 'camera', status: cameraStatus, request: handleRequestCamera },
    { label: 'Microphone', icon: 'microphone', status: micStatus, request: handleRequestMic },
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
        <Text variant="headlineSmall" style={styles.title}>
          Permissions Needed
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          The FAST Check uses your front camera to watch your face and arms, and your microphone to listen as you read a phrase. You're testing yourself — no one else needs to help.
        </Text>
      </View>

      <View style={styles.rows}>
        {rows.map((row) => (
          <List.Item
            key={row.label}
            title={row.label}
            left={(props) => <List.Icon {...props} icon={row.icon} />}
            right={() =>
              row.status === 'granted' ? (
                <IconButton icon="check-circle" iconColor={theme.custom.success} />
              ) : (
                <Button mode="text" onPress={row.request}>
                  Allow
                </Button>
              )
            }
          />
        ))}
      </View>

      <Button
        mode="contained"
        icon={allGranted ? 'arrow-right' : 'alert'}
        onPress={() => setStep('face')}
        style={{ marginTop: Spacing.xl }}
        contentStyle={{ height: 52 }}
      >
        {allGranted ? 'Continue' : 'Continue Anyway'}
      </Button>
      <Text
        variant="bodySmall"
        style={[styles.helper, { color: theme.colors.onSurfaceVariant }]}
      >
        You can also upload photos if camera access is denied.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingTop: Spacing.xl },
  header: { alignItems: 'center' },
  title: { marginTop: Spacing.md },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  rows: { marginTop: Spacing.xl, gap: Spacing.xs },
  helper: { textAlign: 'center', marginTop: Spacing.sm },
});
