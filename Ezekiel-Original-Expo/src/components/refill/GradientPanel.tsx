/**
 * Peach → lavender panel used by the refill builder and every order summary
 * (01.3 "Refill builder" gradient: #FFE8DB @0 → #F1EBF8 @1, vertical).
 */
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { radii, spacing, useTheme } from '@/theme';

export function GradientPanel({ children, style, gap = spacing.refillSectionGap }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={colors.gradientRefill}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[{ borderRadius: radii.card, padding: spacing.refillPadding, gap }, style]}
    >
      {children}
    </LinearGradient>
  );
}
