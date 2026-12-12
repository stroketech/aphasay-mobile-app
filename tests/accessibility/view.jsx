import React from 'react';
import { sampleSession } from './fake';
import { createRoot } from 'react-dom/client';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { buildAppTheme } from '../../src/theme';
import { WelcomeScreen } from '../../src/screens/onboarding/WelcomeScreen';
import { RoleSelectScreen } from '../../src/screens/onboarding/RoleSelectScreen';
import { PermissionsScreen } from '../../src/screens/onboarding/PermissionsScreen';
import { ProfileSetupScreen } from '../../src/screens/onboarding/ProfileSetupScreen';
import { CompleteScreen } from '../../src/screens/onboarding/CompleteScreen';
import { SessionSummaryScreen } from '../../src/screens/selfi/SessionSummaryScreen';
import { CaregiverDashboardScreen } from '../../src/screens/aphasay/CaregiverDashboardScreen';
import { MultiOptionScreen } from '../../src/screens/aphasay/MultiOptionScreen';
import { PatientProfileSetupScreen } from '../../src/screens/aphasay/PatientProfileSetupScreen';
import { ProgressDashboardScreen } from '../../src/screens/aphasay/ProgressDashboardScreen';
import { SessionDetailScreen } from '../../src/screens/aphasay/SessionDetailScreen';
import { SessionHistoryScreen } from '../../src/screens/aphasay/SessionHistoryScreen';
import { PermissionCheckScreen } from '../../src/screens/fastcheck/PermissionCheckScreen';
import { ResultScreen } from '../../src/screens/fastcheck/ResultScreen';
import { PracticeModeScreen } from '../../src/screens/fastcheck/PracticeModeScreen';
import { DisclaimerScreen } from '../../src/screens/fastcheck/DisclaimerScreen';
import { FaceCheckScreen } from '../../src/screens/fastcheck/FaceCheckScreen';
import { ArmCheckScreen } from '../../src/screens/fastcheck/ArmCheckScreen';
import { SpeechCheckScreen } from '../../src/screens/fastcheck/SpeechCheckScreen';
import { SelfiHomeScreen } from '../../src/screens/selfi/SelfiHomeScreen';
import { CalibrationScreen } from '../../src/screens/selfi/CalibrationScreen';
import { ExerciseScreen } from '../../src/screens/selfi/ExerciseScreen';
import { DashboardScreen } from '../../src/screens/dashboard/DashboardScreen';
import { TalkScreen } from '../../src/screens/aphasay/TalkScreen';
import { QuickPhrasesScreen } from '../../src/screens/aphasay/QuickPhrasesScreen';
import { VoiceCloneSetupScreen } from '../../src/screens/aphasay/VoiceCloneSetupScreen';
import { VoiceBridgeHomeScreen } from '../../src/screens/aphasay/VoiceBridgeHomeScreen';
import { LoginScreen } from '../../src/screens/auth/LoginScreen';
import { SettingsScreen } from '../../src/screens/settings/SettingsScreen';
import { CheckFlowScreen } from '../../src/screens/fastcheck/CheckFlowScreen';
import { HomeScreen as FastHomeScreen } from '../../src/screens/fastcheck/HomeScreen';
import { PlaceholderScreen } from '../../src/app/PlaceholderScreen';
const screens = {
  DashboardScreen,
  TalkScreen,
  QuickPhrasesScreen,
  VoiceCloneSetupScreen,
  VoiceBridgeHomeScreen,
  LoginScreen,
  SettingsScreen,
  CheckFlowScreen,
  FastHomeScreen,
  PlaceholderScreen,
  CaregiverDashboardScreen,
  MultiOptionScreen,
  PatientProfileSetupScreen,
  ProgressDashboardScreen,
  SessionDetailScreen,
  SessionHistoryScreen,
  PermissionCheckScreen,
  ResultScreen,
  PracticeModeScreen,
  DisclaimerScreen,
  FaceCheckScreen,
  ArmCheckScreen,
  SpeechCheckScreen,
  SelfiHomeScreen,
  CalibrationScreen,
  ExerciseScreen,
  NavigationScreen,
  WelcomeScreen,
  RoleSelectScreen,
  PermissionsScreen,
  ProfileSetupScreen,
  CompleteScreen,
  SessionSummaryScreen,
};
function App() {
  const [route, set] = React.useState(location.hash.slice(1) || 'Welcome');
  const Screen = screens[route + 'Screen'];
  return (
    <SafeAreaProvider>
      <PaperProvider theme={buildAppTheme(location.search.includes('comfort'))}>
        <Screen
          route={{
            params: {
              session: sampleSession,
              alternatives: sampleSession.alternatives,
              exerciseType: 'vowel-a',
            },
          }}
          isPracticeMode={location.search.includes('practice')}
          navigation={{
            navigate: set,
            replace: set,
            goBack: () => set('RoleSelect'),
            popToTop: () => set('Welcome'),
          }}
        />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
createRoot(document.querySelector('#root')).render(<App />);

import { FloatingTabBar } from '../../src/app/FloatingTabBar';
import { FlatHeader } from '../../src/app/FlatHeader';
import Icon from './icon';
function NavigationScreen() {
  const [index, select] = React.useState(0);
  const routes = ['Dashboard', 'FASTCheck', 'Speak', 'Selfi', 'Settings'].map((name) => ({
    key: name,
    name,
  }));
  const descriptors = Object.fromEntries(
    routes.map(({ key }, i) => [
      key,
      {
        options: {
          tabBarLabel: ['Home', 'FAST', 'Speak', 'Selfie', 'Settings'][i],
          tabBarIcon: (props) => (
            <Icon
              {...props}
              name={['view-dashboard', 'heart-pulse', 'message-text', 'face-recognition', 'cog'][i]}
            />
          ),
        },
      },
    ]),
  );
  return (
    <>
      <FlatHeader
        back={{}}
        options={{ title: 'Edit Phrase' }}
        route={{ name: 'Edit' }}
        navigation={{ goBack: () => select(0) }}
      />
      <div style={{ flex: 1 }} />
      <FloatingTabBar
        state={{ index, routes }}
        descriptors={descriptors}
        navigation={{
          emit: () => ({}),
          navigate: (name) => select(routes.findIndex((r) => r.name === name)),
        }}
      />
    </>
  );
}
