/** Merchant Home stack: dashboard → stock & prices, decline order. */
import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

export default function MerchantHomeStack() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surfaceApp } }} />;
}
