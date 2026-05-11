import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'react-native';
import { RootNavigator } from './src/app/RootNavigator';
import { ThemeProvider } from './src/theme';
import { useAppStore } from './src/stores/useAppStore';
import { useAuthStore } from './src/stores/useAuthStore';

export default function App() {
  const comfortMode = useAppStore((s) => s.isComfortModeEnabled);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    restoreSession();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider comfortMode={comfortMode}>
        <NavigationContainer>
          <StatusBar barStyle="dark-content" />
          <RootNavigator />
        </NavigationContainer>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
