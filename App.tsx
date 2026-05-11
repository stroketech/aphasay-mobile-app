import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import { RootNavigator } from "./src/app/RootNavigator";
import { GlobalStatusBar } from "./src/app/GlobalStatusBar";
import { buildAppTheme } from "./src/theme";
import { useAppStore } from "./src/stores/useAppStore";
import { useAuthStore } from "./src/stores/useAuthStore";
import { seedKeysFromEnv } from "./src/services/networking/apiKeyManager";

export default function App() {
  const comfortMode = useAppStore((s) => s.isComfortModeEnabled);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const theme = useMemo(() => buildAppTheme(comfortMode), [comfortMode]);

  useEffect(() => {
    restoreSession();
    void seedKeysFromEnv();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <View style={{ flex: 1 }}>
            <NavigationContainer theme={theme as any}>
              <RootNavigator />
            </NavigationContainer>
            <GlobalStatusBar />
          </View>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
