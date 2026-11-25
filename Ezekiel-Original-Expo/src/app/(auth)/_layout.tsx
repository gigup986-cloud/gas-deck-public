/** Onboarding stack — only reachable while signed out. */
import { Redirect, Stack } from 'expo-router';

import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme';

export default function AuthLayout() {
  const { colors } = useTheme();
  const user = useSessionStore((s) => s.user);
  if (user) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
