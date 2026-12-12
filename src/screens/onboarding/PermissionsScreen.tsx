import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SetupPage } from './SetupPage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Spacing } from '../../theme';
import { requestCamera } from '../../services/device/permissions';
import { OnboardingStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Permissions'>;

export function PermissionsScreen({ navigation }: Props) {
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
    <SetupPage label="Continue" onPress={() => navigation.navigate('ProfileSetup')} onBack={navigation.goBack}>
      <View style={styles.content}>
        <Text accessibilityRole="header" variant="headlineMedium">Your privacy</Text>
        <Text variant="bodyLarge">You can finish setup without giving any permissions.</Text>
        <Text variant="titleLarge">Speech and text</Text>
        <Text variant="bodyLarge">
          Talk lets you listen first. Only Send once shares the clip with OpenAI for text and wording suggestions. FAST can send speech to OpenAI for transcription.
        </Text>
        <Text variant="bodyLarge">
          The communication board uses your device voice, which may use the network. Other voice features can send text to OpenAI or ElevenLabs.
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
      </View>
    </SetupPage>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.md },
  action: { minHeight: 52 },
});
