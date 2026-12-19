import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AphaSayStackParamList } from '../../types/navigation';
import { FlatHeader } from '../FlatHeader';
import { VoiceBridgeHomeScreen } from '../../screens/aphasay/VoiceBridgeHomeScreen';
import { ConversationCards } from '../../screens/aphasay/ConversationCards';
import { TalkScreen } from '../../screens/aphasay/TalkScreen';
import { MultiOptionScreen } from '../../screens/aphasay/MultiOptionScreen';
import { QuickPhrasesScreen } from '../../screens/aphasay/QuickPhrasesScreen';
import { SessionHistoryScreen } from '../../screens/aphasay/SessionHistoryScreen';
import { SessionDetailScreen } from '../../screens/aphasay/SessionDetailScreen';
import { ProgressDashboardScreen } from '../../screens/aphasay/ProgressDashboardScreen';
import { CaregiverDashboardScreen } from '../../screens/aphasay/CaregiverDashboardScreen';
import { PatientProfileSetupScreen } from '../../screens/aphasay/PatientProfileSetupScreen';

const Stack = createNativeStackNavigator<AphaSayStackParamList>();

export function AphaSayStack() {
  return (
    <Stack.Navigator screenOptions={{ header: (props) => <FlatHeader {...props} /> }}>
      <Stack.Screen
        name="VoiceBridgeHome"
        component={VoiceBridgeHomeScreen}
        options={{ title: 'Speak', headerShown: false }}
      />
      <Stack.Screen name="ConversationCards" component={ConversationCards} options={{ title: "Conversation cards" }} />
      <Stack.Screen name="Talk" component={TalkScreen} options={{ title: 'Talk' }} />
      {__DEV__ && (
        <Stack.Screen
          name="LanguagePractice"
          getComponent={() => require('../../practice/LanguagePracticeScreen').LanguagePracticeScreen}
          options={{ title: 'Language practice' }}
        />
      )}
      <Stack.Screen name="MultiOption" component={MultiOptionScreen} options={{ title: 'Choose' }} />
      <Stack.Screen name="QuickPhrases" component={QuickPhrasesScreen} options={{ title: 'Communication board' }} />
      <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ title: 'History' }} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} options={{ title: 'Session' }} />
      <Stack.Screen name="ProgressDashboard" component={ProgressDashboardScreen} options={{ title: 'Progress' }} />
      <Stack.Screen name="CaregiverDashboard" component={CaregiverDashboardScreen} options={{ title: 'Dashboard' }} />
      <Stack.Screen name="PatientProfileSetup" component={PatientProfileSetupScreen} options={{ title: 'Profile' }} />
      {__DEV__ && (
        <Stack.Screen name="PronunciationReview" options={{ title: "Practice" }}
          getComponent={() => require("../../practice/pronunciation/PracticeReview").PracticeReview} />
      )}
    </Stack.Navigator>
  );
}
