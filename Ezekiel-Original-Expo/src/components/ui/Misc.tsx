/**
 * Small shared primitives: IconButton, Avatar, Divider, PriceRow, Toggle,
 * IconTile.
 */
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { borders, radii, sizes, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** Square icon control: 40 px notification button / 36 px back button. */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = sizes.iconButton,
  iconSize = 22,
  bordered = true,
}: {
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  iconSize?: number;
  bordered?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: radii.avatar,
          backgroundColor: colors.surfaceCard,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: bordered ? borders.hairline : 0,
          borderColor: colors.borderDefault,
        },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Icon icon={icon} size={iconSize} />
    </Pressable>
  );
}

/** Initials avatar: 42 px, radius 14 (merchant) or round (customer). */
export function Avatar({ initials, round = false, size = sizes.avatar }: { initials: string; round?: boolean; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: round ? size / 2 : radii.avatar,
        backgroundColor: colors.surfaceSelected,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="bodySmall" weight="extraBold" color="actionPrimaryText">
        {initials}
      </AppText>
    </View>
  );
}

/** Rounded icon tile used in notices, reassurance and payment options. */
export function IconTile({
  icon,
  tone = 'card',
  size = 39,
  iconSize = 22,
}: {
  icon: LucideIcon;
  tone?: 'card' | 'success' | 'peach' | 'lavender';
  size?: number;
  iconSize?: number;
}) {
  const { colors } = useTheme();
  const bg = {
    card: colors.surfaceCard,
    success: colors.statusSuccessSurface,
    peach: colors.brandPeach,
    lavender: colors.surfaceSelected,
  }[tone];
  const fg = tone === 'success' ? 'statusSuccessContent' : tone === 'peach' ? 'illustrationCoral' : 'actionPrimaryText';
  return (
    <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon icon={icon} size={iconSize} color={fg} />
    </View>
  );
}

export function Divider({ color, style }: { color?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: 1, backgroundColor: color ?? colors.borderDefault }, style]} />;
}

/** "Label ........ ₦18,500" row used in every price breakdown. */
export function PriceRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <View style={styles.priceRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant={emphasis ? 'body' : 'bodySmall'} weight={emphasis ? 'extraBold' : 'regular'} color={emphasis ? 'textPrimary' : 'textSecondary'}>
        {label}
      </AppText>
      <AppText variant="bodySmall" weight="extraBold">
        {value}
      </AppText>
    </View>
  );
}

/** Availability switch (merchant "You're open for orders"). */
export function Toggle({ value, onValueChange, accessibilityLabel }: { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel: string }) {
  const { colors } = useTheme();
  // Lazily-created, stable animated value (state, not a ref, so render may read it).
  const [anim] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [anim, value]);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 21] });

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      aria-checked={value}
      hitSlop={8}
      style={[styles.track, { backgroundColor: value ? colors.statusSuccessContent : colors.textSecondary }]}
    >
      <Animated.View style={[styles.thumb, { backgroundColor: colors.onActionPrimary, transform: [{ translateX }] }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  track: { width: 44, height: 26, borderRadius: radii.pill, justifyContent: 'center' },
  thumb: { width: 20, height: 20, borderRadius: 10 },
});
