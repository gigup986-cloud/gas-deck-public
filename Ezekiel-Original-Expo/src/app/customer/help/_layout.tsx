/** Help tab stack: support options → AI agent chat. */
import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

export default function HelpStack() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
