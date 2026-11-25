/**
 * Screens shared by customers and merchants (notifications, account
 * settings, support). Pushed over the tab bar; requires a signed-in user.
 */
import { Redirect, Stack } from 'expo-router';

import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme';

export default function SignedInLayout() {
  const { colors } = useTheme();
  const user = useSessionStore((s) => s.user);
  if (!user) return <Redirect href="/welcome" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
