import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FastCheckStackParamList } from '../../types/navigation';
import { useTheme } from '../../theme';
import { HomeScreen } from '../../screens/fastcheck/HomeScreen';
import { CheckFlowScreen } from '../../screens/fastcheck/CheckFlowScreen';
import { PracticeModeScreen } from '../../screens/fastcheck/PracticeModeScreen';

const Stack = createNativeStackNavigator<FastCheckStackParamList>();

export function FastCheckStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'FAST Check' }} />
      <Stack.Screen name="CheckFlow" component={CheckFlowScreen} options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="PracticeMode" component={PracticeModeScreen} options={{ title: 'Practice Mode' }} />
    </Stack.Navigator>
  );
}
