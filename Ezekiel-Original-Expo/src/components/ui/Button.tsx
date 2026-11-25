/**
 * Primary action recipe (04.1): 54 px high, radius 16, 15 Bold label,
 * 19 px trailing icon with a 10 px gap. Width is 354 (screen) or 314
 * (inside the refill builder) — i.e. it stretches to its container.
 *
 * Variants:
 *  - primary   violet fill, white label (observed)
 *  - secondary white card, violet label, hairline border (observed: "Change landmark")
 *  - ghost     text only (observed: "Decline")
 *
 * Pressed / disabled / loading are listed as "pending design" in the handoff;
 * the treatments below are conservative placeholders.
 */
import { ArrowRight, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { borders, radii, sizes, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** Trailing icon; defaults to the arrow used on every forward CTA. Pass null for none. */
  icon?: LucideIcon | null;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon = ArrowRight,
  loading = false,
  disabled = false,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const inactive = disabled || loading;

  const container: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: colors.actionPrimary }
      : variant === 'secondary'
        ? { backgroundColor: colors.surfaceCard, borderWidth: borders.hairline, borderColor: colors.borderDefault }
        : { backgroundColor: 'transparent' };

  const labelColor = variant === 'primary' ? 'onActionPrimary' : variant === 'ghost' ? 'textSecondary' : 'actionPrimaryText';

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      aria-disabled={inactive}
      aria-busy={loading}
      style={({ pressed }) => [
        styles.base,
        container,
        pressed && !inactive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onActionPrimary : colors.actionPrimaryText} />
      ) : (
        <View style={styles.content}>
          <AppText variant="cta" color={labelColor} numberOfLines={1}>
            {label}
          </AppText>
          {icon ? <Icon icon={icon} size={sizes.ctaIcon} color={labelColor} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.ctaHeight,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.refillPadding,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.buttonIconLabel,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.5 },
});
