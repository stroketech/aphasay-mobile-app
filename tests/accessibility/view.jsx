import React from 'react';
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
const screens = {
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
          navigation={{
            navigate: set,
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
