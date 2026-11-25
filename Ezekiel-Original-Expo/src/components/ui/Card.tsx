/**
 * Flat surface container. The design has no shadows — depth comes from fills
 * and hairline borders only (03.4 "Soft corners, flat layers").
 */
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { borders, radii, useTheme } from '@/theme';

export type CardTone = 'default' | 'selected' | 'highlight' | 'notice' | 'success' | 'plain';

type Props = {
  children: ReactNode;
  tone?: CardTone;
  radius?: number;
  padding?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Card({ children, tone = 'default', radius = radii.card, padding = 16, style, testID }: Props) {
  const { colors } = useTheme();

  const toneStyle: Record<CardTone, ViewStyle> = {
    default: { backgroundColor: colors.surfaceCard, borderWidth: borders.hairline, borderColor: colors.borderDefault },
    selected: { backgroundColor: colors.surfaceSelected, borderWidth: borders.selected, borderColor: colors.borderSelected },
    highlight: { backgroundColor: colors.surfaceCard, borderWidth: borders.selected, borderColor: colors.borderSelected },
    notice: { backgroundColor: colors.noticeSurface },
    success: { backgroundColor: colors.statusSuccessSurface },
    plain: { backgroundColor: colors.surfaceCard },
  };

  return (
    <View testID={testID} style={[{ borderRadius: radius, padding }, toneStyle[tone], style]}>
      {children}
    </View>
  );
}
