import React, { useEffect, useMemo } from "react";
import { AppState, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import { RootNavigator } from "./src/app/RootNavigator";
import { GlobalStatusBar } from "./src/app/GlobalStatusBar";
import { buildAppTheme } from "./src/theme";
import { useAppStore } from "./src/stores/useAppStore";
import { useAuthStore } from "./src/stores/useAuthStore";
import * as Speech from "expo-speech";
import { stop as stopPlayback } from "./src/services/device/audioPlayback";
import { stopRecording } from "./src/services/device/audioRecording";
import { identityEnabled } from "./src/config/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { OwnerContext } from "./src/stores/privateStore";
import { seedKeysFromEnv } from "./src/services/networking/apiKeyManager";

export default function App() {
  const namespace = useAuthStore((s) => s.namespace);
  const owner = useMemo(() => ({ namespace }), [namespace]);

  useEffect(() => {
    // Retire the old unscoped Supabase session without reading or linking it.
    if (identityEnabled) {
      void AsyncStorage.removeItem("sb-btrvxnnbnzfzbyoqsmus-auth-token").catch(() => {});
    }
    void seedKeysFromEnv();
    const unsubscribe = useAuthStore.subscribe((next, last) => {
      if (next.namespace === last.namespace) return;
      void stopRecording().catch(() => {});
      void stopPlayback().catch(() => {});
      void Speech.stop().catch(() => {});
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void useAuthStore.getState().verify();
      else useAuthStore.getState().cancel();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void useAuthStore.getState().verify();
    }, 60000);
    return () => {
      unsubscribe();
      subscription.remove();
      clearInterval(timer);
    };
  }, []);

  return (
    <OwnerContext.Provider key={namespace} value={owner}>
      <Workspace />
    </OwnerContext.Provider>
  );
}

function Workspace() {
  const comfortMode = useAppStore((s) => s.isComfortModeEnabled);
  const theme = useMemo(() => buildAppTheme(comfortMode), [comfortMode]);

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
