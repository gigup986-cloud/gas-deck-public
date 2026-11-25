/**
 * Root layout: loads Plus Jakarta Sans, restores the saved session, holds the
 * splash screen until both are ready, and provides theme + offline banner.
 * Also exports the app-wide ErrorBoundary (crash fallback screen).
 */
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Button } from '@/components/ui/Button';
import { captureException } from '@/services/logger';
import { useSessionHydrated } from '@/store/sessionStore';
import { ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* Splash may already be hidden (fast refresh) — safe to ignore. */
});

function RootNavigator() {
  const { scheme, colors } = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: colors.surfaceApp }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="customer" options={{ animation: 'fade' }} />
        <Stack.Screen name="merchant" options={{ animation: 'fade' }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const hydrated = useSessionHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  // Render nothing until fonts and the saved session resolve; font errors fall back to system fonts.
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Shown instead of a blank/red screen if any route throws while rendering. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    captureException(error, { where: 'root-error-boundary' });
  }, [error]);

  // Kept dependency-light: the theme provider may be what failed.
  return (
    <View style={styles.error}>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorBody}>Sorry — the app hit an unexpected problem. Your orders are safe. Try again, or restart the app.</Text>
      <Button label="Try again" onPress={retry} icon={null} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  error: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#FBF9F7' },
  errorTitle: { fontSize: 22, fontWeight: '800', color: '#292136' },
  errorBody: { fontSize: 14, lineHeight: 20, color: '#81798A' },
});
