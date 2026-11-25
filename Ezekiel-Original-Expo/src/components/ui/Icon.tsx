/**
 * Icon wrapper around lucide (the outline family used in the Figma file).
 * Enforces the observed 1.8 px round stroke so glyph weight stays consistent.
 */
import type { LucideIcon } from 'lucide-react-native';

import { ICON_STROKE, useTheme, type ColorTokens } from '@/theme';

type IconColorToken = {
  [K in keyof ColorTokens]: ColorTokens[K] extends string ? K : never;
}[keyof ColorTokens];

export type IconProps = {
  icon: LucideIcon;
  size?: number;
  color?: IconColorToken;
  /** Raw colour, for the rare case it is not a theme role (e.g. on the dark summary). */
  rawColor?: string;
  strokeWidth?: number;
};

export function Icon({ icon: Glyph, size = 18, color = 'textPrimary', rawColor, strokeWidth = ICON_STROKE }: IconProps) {
  const { colors } = useTheme();
  return (
    // Decorative: meaningful icons get their label from the parent control.
    <Glyph size={size} color={rawColor ?? colors[color]} strokeWidth={strokeWidth} />
  );
}
