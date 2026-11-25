/**
 * The only text primitive screens should use. It binds the Figma type roles
 * (`variant`) and colour roles (`color`) so raw font sizes/hex values never
 * leak into screens.
 */
import { Text, type TextProps, type TextStyle } from 'react-native';

import { fontFamily, typeScale, useTheme, type ColorTokens, type FontWeightName, type TypeVariant } from '@/theme';

type TextColorToken = {
  [K in keyof ColorTokens]: ColorTokens[K] extends string ? K : never;
}[keyof ColorTokens];

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  color?: TextColorToken;
  /** Override weight for observed size/weight combinations (e.g. 13 SemiBold). */
  weight?: FontWeightName;
  align?: TextStyle['textAlign'];
};

/** Small sizes (≤ 12 px) are capped so OS text scaling doesn't break layouts. */
const SMALL_TEXT_MAX_SCALE = 1.6;
const DEFAULT_MAX_SCALE = 2;

export function AppText({
  variant = 'body',
  color = 'textPrimary',
  weight,
  align,
  style,
  maxFontSizeMultiplier,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  const base = typeScale[variant];
  const isSmall = (base.fontSize ?? 14) <= 12;

  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (isSmall ? SMALL_TEXT_MAX_SCALE : DEFAULT_MAX_SCALE)}
      style={[
        base,
        { color: colors[color] },
        weight && { fontFamily: fontFamily[weight] },
        align && { textAlign: align },
        style,
      ]}
    />
  );
}
