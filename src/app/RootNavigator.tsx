import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../stores/useAuthStore';
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { DisclaimerScreen } from '../screens/fastcheck/DisclaimerScreen';
import { useAppStore } from '../stores/useAppStore';

import { PracticeScreen } from '../practice/PracticeScreen';
import { practiceEnabled } from '../practice/homeRuntime';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const hasAcknowledgedDisclaimer = useAppStore((s) => s.hasAcknowledgedDisclaimer);
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);

  const { currentUser, signOut } = useAuthStore();
  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!hasAcknowledgedDisclaimer ? (
          <Stack.Screen name="Disclaimer" component={DisclaimerScreen} />
        ) : !hasCompletedOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        ) : (
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        )}
        {hasAcknowledgedDisclaimer && practiceEnabled() && (
          <Stack.Screen name="PracticeHomeSession" component={PracticeScreen}
            options={{ headerShown: true, title: '', headerBackTitle: 'Back' }} />
        )}
      </Stack.Navigator>
      {currentUser && (!hasAcknowledgedDisclaimer || !hasCompletedOnboarding) && (
        <SafeAreaView edges={['bottom']}>
          <Button onPress={signOut}>Sign out of AphaSay</Button>
        </SafeAreaView>
      )}
    </>
  );
}
