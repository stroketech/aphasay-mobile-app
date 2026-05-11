import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { MainTabNavigator } from './MainTabNavigator';
import { DisclaimerScreen } from '../screens/fastcheck/DisclaimerScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { useAppStore } from '../stores/useAppStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const hasAcknowledgedDisclaimer = useAppStore((s) => s.hasAcknowledgedDisclaimer);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!hasAcknowledgedDisclaimer ? (
        <Stack.Screen name="Disclaimer" component={DisclaimerScreen} />
      ) : (
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      )}
      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="Login" component={LoginScreen} />
      </Stack.Group>
    </Stack.Navigator>
  );
}
