import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../../theme';
import { requestCamera } from '../../services/device/permissions';
import { OnboardingStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Permissions'>;

export function PermissionsScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const pending = useRef(false);
  const [status, setStatus] = useState<'idle' | 'asking' | 'allowed' | 'unavailable'>('idle');

  // Selfie needs camera access before calibration. Talk and FAST have their own prompts.
  async function enableCamera() {
    if (pending.current) return;
    pending.current = true;
    setStatus('asking');
    try {
      setStatus(await requestCamera() ? 'allowed' : 'unavailable');
    } catch {
      setStatus('unavailable');
    } finally {
      pending.current = false;
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" variant="headlineMedium">Your privacy</Text>
        <Text variant="bodyLarge">You can finish setup without giving any permissions.</Text>
        <Text variant="titleLarge">Speech and text</Text>
        <Text variant="bodyLarge">
          Talk and FAST send recordings to OpenAI to turn speech into text. Talk can also send profile, family and health details to suggest words.
        </Text>
        <Text variant="bodyLarge">
          Reading phrases aloud can send text to OpenAI or, for a custom voice, ElevenLabs.
        </Text>
        <Text variant="titleLarge">Location</Text>
        <Text variant="bodyLarge">
          FAST may ask for your location for a call script. AphaSay does not send it through the phone call.
        </Text>
        <Text variant="titleLarge">Camera</Text>
        <Text variant="bodyLarge">Selfie and FAST use the camera to follow movement. You can change access in device settings.</Text>
        {status === 'idle' || status === 'asking' ? (
          <Button mode="outlined" disabled={status === 'asking'} onPress={enableCamera} contentStyle={styles.action}>
            Allow camera
          </Button>
        ) : (
          <Text accessibilityLiveRegion="polite" variant="bodyLarge">
            {status === 'allowed' ? 'Camera allowed.' : 'Camera unavailable. You can still continue.'}
          </Text>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Button mode="contained" contentStyle={styles.action} onPress={() => navigation.navigate('ProfileSetup')}>
          Continue
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md },
  footer: { padding: Spacing.md },
  action: { minHeight: 52 },
});
