import { LoginScreen } from '../../screens/auth/LoginScreen';
import { identityEnabled } from '../../config/supabase';
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../types/navigation';
import { FlatHeader } from '../FlatHeader';
import { SettingsScreen } from '../../screens/settings/SettingsScreen';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ header: (props) => <FlatHeader {...props} /> }}>
      <Stack.Screen
        name="SettingsHome"
        component={SettingsScreen}
        options={{ title: 'Settings', headerShown: false }}
      />
      {identityEnabled && (
        <Stack.Screen name="Identity" component={LoginScreen} options={{ title: 'Account' }} />
      )}
    </Stack.Navigator>
  );
}
