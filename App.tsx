import React, { useEffect, useMemo } from "react";
import { AppState, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import * as Font from "expo-font";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

// THE icon-rendering bug, explained.
//
// @expo/vector-icons registers its MaterialCommunityIcons font under family
// name `'material-community'` (see node_modules/@expo/vector-icons/build/
// MaterialCommunityIcons.js — `createIconSet(glyphMap, 'material-community',
// font)`). react-native-paper's internal Icon resolver, however, renders
// glyphs with `fontFamily: 'MaterialCommunityIcons'` — a different family
// name. The OS can't find that family, so every Paper glyph paints blank.
//
// Fix: load the same .ttf and register it under BOTH family names so
// whichever name a renderer asks for is found. We require the TTF from
// `react-native-vector-icons/Fonts/...` (a publicly stable, supported path
// shipped by the package) instead of @expo/vector-icons' internal vendor
// folder.
const MCI_TTF = require("react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf");
Font.loadAsync({
  // Family name Paper looks up.
  MaterialCommunityIcons: MCI_TTF,
  // Family name @expo/vector-icons looks up.
  "material-community": MCI_TTF,
}).catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[fonts] MCI font registration failed:", err);
});
// Suppress unused-import warning for the type alias above.
void MaterialCommunityIcons;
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

// react-native-paper v5 looks up icons through react-native-vector-icons by
// default. Its font isn't auto-bundled by Expo's release build, so every
// Paper icon renders as a blank box. Routing through @expo/vector-icons
// (which bundles fonts via expo-asset) fixes it. Documented at:
// https://callstack.github.io/react-native-paper/docs/guides/icons
const paperSettings = {
  icon: (props: React.ComponentProps<typeof MaterialCommunityIcons>) => (
    <MaterialCommunityIcons {...props} />
  ),
};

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
        <PaperProvider theme={theme} settings={paperSettings}>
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
