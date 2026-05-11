import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AphaSayStackParamList } from '../../types/navigation';
import { useTheme } from '../../theme';
import { VoiceBridgeHomeScreen } from '../../screens/aphasay/VoiceBridgeHomeScreen';
import { TalkScreen } from '../../screens/aphasay/TalkScreen';
import { MultiOptionScreen } from '../../screens/aphasay/MultiOptionScreen';
import { QuickPhrasesScreen } from '../../screens/aphasay/QuickPhrasesScreen';
import { QuickPhraseEditorScreen } from '../../screens/aphasay/QuickPhraseEditorScreen';
import { SessionHistoryScreen } from '../../screens/aphasay/SessionHistoryScreen';
import { SessionDetailScreen } from '../../screens/aphasay/SessionDetailScreen';
import { ProgressDashboardScreen } from '../../screens/aphasay/ProgressDashboardScreen';
import { CaregiverDashboardScreen } from '../../screens/aphasay/CaregiverDashboardScreen';
import { VoiceCloneSetupScreen } from '../../screens/aphasay/VoiceCloneSetupScreen';
import { PatientProfileSetupScreen } from '../../screens/aphasay/PatientProfileSetupScreen';

const Stack = createNativeStackNavigator<AphaSayStackParamList>();

export function AphaSayStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="VoiceBridgeHome" component={VoiceBridgeHomeScreen} options={{ title: 'Speak' }} />
      <Stack.Screen name="Talk" component={TalkScreen} options={{ title: 'Talk' }} />
      <Stack.Screen name="MultiOption" component={MultiOptionScreen} options={{ title: 'Choose' }} />
      <Stack.Screen name="QuickPhrases" component={QuickPhrasesScreen} options={{ title: 'Phrases' }} />
      <Stack.Screen name="QuickPhraseEditor" component={QuickPhraseEditorScreen} options={{ title: 'Edit Phrase' }} />
      <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ title: 'History' }} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} options={{ title: 'Session' }} />
      <Stack.Screen name="ProgressDashboard" component={ProgressDashboardScreen} options={{ title: 'Progress' }} />
      <Stack.Screen name="CaregiverDashboard" component={CaregiverDashboardScreen} options={{ title: 'Dashboard' }} />
      <Stack.Screen name="VoiceCloneSetup" component={VoiceCloneSetupScreen} options={{ title: 'Voice Clone' }} />
      <Stack.Screen name="PatientProfileSetup" component={PatientProfileSetupScreen} options={{ title: 'Profile' }} />
    </Stack.Navigator>
  );
}
