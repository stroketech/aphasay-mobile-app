import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SelfiStackParamList } from '../../types/navigation';
import { useTheme } from '../../theme';
import { SelfiHomeScreen } from '../../screens/selfi/SelfiHomeScreen';
import { CalibrationScreen } from '../../screens/selfi/CalibrationScreen';
import { ExerciseScreen } from '../../screens/selfi/ExerciseScreen';
import { SessionSummaryScreen } from '../../screens/selfi/SessionSummaryScreen';

const Stack = createNativeStackNavigator<SelfiStackParamList>();

export function SelfiStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="SelfiHome" component={SelfiHomeScreen} options={{ title: 'Selfi Mode' }} />
      <Stack.Screen name="Calibration" component={CalibrationScreen} options={{ title: 'Calibration' }} />
      <Stack.Screen name="Exercise" component={ExerciseScreen} options={{ title: 'Exercise' }} />
      <Stack.Screen name="SessionSummary" component={SessionSummaryScreen} options={{ title: 'Summary' }} />
    </Stack.Navigator>
  );
}
