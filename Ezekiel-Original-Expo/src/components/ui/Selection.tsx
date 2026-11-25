/**
 * Selection controls (04.2).
 *
 *  - RadioIndicator  the ring/dot used on role cards, payment and method rows
 *  - OptionButton    48 px segmented option (radius chips, map/list toggle,
 *                    cylinder sizes). Selected = violet fill + white label.
 *  - ChoiceCard      role card (≈172 × 95, radius 16, padding 14). Selected =
 *                    lavender fill + 1.5 px violet outline; unselected = white
 *                    + #EEE8F0 hairline.
 */
import { Check, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { borders, radii, sizes, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export function RadioIndicator({ selected, size = 20 }: { selected: boolean; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: borders.selected,
        borderColor: selected ? colors.borderSelected : colors.textSecondary,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceCard,
      }}
    >
      {selected ? (
        <View
          style={{ width: size * 0.5, height: size * 0.5, borderRadius: size / 4, backgroundColor: colors.actionPrimary }}
        />
      ) : null}
    </View>
  );
}

type OptionButtonProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: LucideIcon;
  radius?: number;
  /** "radio" for mutually exclusive values, "tab" for view switches. */
  role?: 'radio' | 'tab';
  style?: StyleProp<ViewStyle>;
};

export function OptionButton({ label, selected, onPress, icon, radius = radii.control, role = 'radio', style }: OptionButtonProps) {
  const { colors } = useTheme();
  const fg = selected ? 'onActionPrimary' : 'textPrimary';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      aria-selected={role === 'tab' ? selected : undefined}
      aria-checked={role === 'radio' ? selected : undefined}
      style={({ pressed }) => [
        styles.option,
        { borderRadius: radius, backgroundColor: selected ? colors.actionPrimary : colors.surfaceCard },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {icon ? <Icon icon={icon} size={sizes.inputIcon} color={fg} /> : null}
      <AppText variant="cta" color={fg} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

type ChoiceCardProps = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ChoiceCard({ title, subtitle, icon, selected, onPress, disabled = false, style }: ChoiceCardProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${subtitle}${disabled ? ', unavailable' : ''}`}
      aria-checked={selected}
      style={({ pressed }) => [
        styles.choice,
        disabled && { opacity: 0.55 },
        selected
          ? { backgroundColor: colors.surfaceSelected, borderColor: colors.borderSelected, borderWidth: borders.selected }
          : { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault, borderWidth: borders.hairline },
        pressed && !disabled && { opacity: 0.9 },
        style,
      ]}
    >
      <View style={styles.choiceTop}>
        <Icon icon={icon} size={21} color={selected ? 'actionPrimaryText' : 'textPrimary'} />
        <RadioIndicator selected={selected} size={15} />
      </View>
      <AppText variant="body" weight="extraBold" style={styles.choiceTitle}>
        {title}
      </AppText>
      <AppText variant="micro" color="textSecondary">
        {subtitle}
      </AppText>
    </Pressable>
  );
}

/** Square checkbox with a label (consent, settings). Label can contain links. */
export function Checkbox({
  checked,
  onToggle,
  label,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  /** Plain-text label used for accessibility. */
  label: string;
  /** Rich visible label (may include inline links). */
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.checkRow}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        aria-checked={checked}
        hitSlop={10}
        style={[
          styles.checkBox,
          {
            borderColor: checked ? colors.borderSelected : colors.textSecondary,
            backgroundColor: checked ? colors.actionPrimary : colors.surfaceCard,
          },
        ]}
      >
        {checked ? <Icon icon={Check} size={14} color="onActionPrimary" strokeWidth={2.6} /> : null}
      </Pressable>
      <View style={styles.checkLabel}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: borders.selected, alignItems: 'center', justifyContent: 'center' },
  checkLabel: { flex: 1, paddingTop: 2 },
  option: {
    flex: 1,
    minHeight: sizes.optionHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  choice: {
    flex: 1,
    minHeight: 95,
    borderRadius: radii.control,
    padding: spacing.roleCardPadding,
  },
  choiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  choiceTitle: { marginTop: 5, fontSize: 15 },
});
