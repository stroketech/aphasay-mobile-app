import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { MainTabNavigator } from './MainTabNavigator';
import { DisclaimerScreen } from '../screens/fastcheck/DisclaimerScreen';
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
    </Stack.Navigator>
  );
}
