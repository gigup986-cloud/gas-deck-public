/**
 * Status badge (04.3): radius 99, 10 px horizontal / 6 px vertical padding,
 * 11 px Bold label, optional 13 px icon. Green = success / available.
 */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radii, sizes, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type BadgeTone = 'lavender' | 'peach' | 'success' | 'neutral';

type Props = {
  label: string;
  tone?: BadgeTone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, tone = 'lavender', icon, style }: Props) {
  const { colors } = useTheme();

  const palette = {
    lavender: { bg: colors.surfaceSelected, fg: 'actionPrimaryText' },
    peach: { bg: colors.brandPeach, fg: 'textPrimary' },
    success: { bg: colors.statusSuccessSurface, fg: 'statusSuccessContent' },
    neutral: { bg: colors.surfaceCard, fg: 'textPrimary' },
  } as const;
  const { bg, fg } = palette[tone];

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {icon ? <Icon icon={icon} size={13} color={fg} /> : null}
      <AppText variant="badge" color={fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: sizes.badgeHeight,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
  },
});
