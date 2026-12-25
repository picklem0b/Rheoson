/**
 * Root layout: waits for fonts and saved settings behind the splash screen,
 * mounts query, data, and theme providers, and renders the tab stack.
 */
import { QueryClientProvider } from '@tanstack/react-query';
import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@/api/query/query.client';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { PlayerOverlaySlot } from '@/components/layout/PlayerOverlaySlot';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { PlayerHost } from '@/features/player/PlayerHost';
import { useSettingsStore } from '@/stores/settings/settings.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import { durations } from '@/theme/tokens/motion.tokens';
import { figtreeFontFamily } from '@/theme/tokens/typography.tokens';
import { useTheme } from '@/theme/provider/useTheme';

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync().catch(() => undefined);
  if (!isRunningInExpoGo()) {
    SplashScreen.setOptions({ duration: durations.standard, fade: true });
  }
}

function RootNavigator() {
  const theme = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen
          name="player"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
      <PlayerOverlaySlot>
        <PlayerHost />
      </PlayerOverlaySlot>
      <OfflineBanner />
    </View>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => createQueryClient());
  const [fontsLoaded, fontError] = useFonts({
    [figtreeFontFamily]: require('../../assets/fonts/figtree.ttf'),
  });
  const fontsReady = fontsLoaded || Boolean(fontError);
  const hydrated = useSettingsStore((state) => state.hydrated);
  const hydrate = useSettingsStore((state) => state.hydrate);
  const themeOverride = useSettingsStore((state) => state.theme);
  const amoled = useSettingsStore((state) => state.amoled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const ready = fontsReady && hydrated;

  useEffect(() => {
    if (!hydrated) {
      void hydrate();
    }
  }, [hydrate, hydrated]);

  useEffect(() => {
    if (ready && Platform.OS !== 'web') {
      SplashScreen.hide();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <DataServicesProvider>
            <ThemeProvider
              themeOverride={themeOverride}
              onThemeChange={setTheme}
              amoled={amoled}
              hapticsEnabled={hapticsEnabled}
              fontsReady={fontsLoaded}
            >
              <RootNavigator />
            </ThemeProvider>
          </DataServicesProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
