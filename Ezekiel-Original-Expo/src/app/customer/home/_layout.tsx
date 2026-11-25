/**
 * Home tab stack: dashboard → refill flow (steps 1–4 and payment status).
 * The bottom nav stays visible with Home active, as in the Figma screens.
 */
import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

export default function HomeStack() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
