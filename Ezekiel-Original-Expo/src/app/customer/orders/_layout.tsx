/** Orders tab stack: list → order detail ("Your gas merchant"). */
import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

export default function OrdersStack() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
