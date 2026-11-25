/**
 * Payment method choices (Figma "Payment method" / "Payment / Online selected").
 *
 *  PaymentOptionCard  "A Pay on Delivery" / "B Pay Online" radio cards
 *  MethodRow          Card · Bank transfer · USSD · Mobile money rows
 */
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { borders, radii, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { IconTile, RadioIndicator } from '../ui';

type CardProps = {
  letter: 'A' | 'B';
  title: string;
  description: string;
  icon: LucideIcon;
  iconTone: 'peach' | 'card' | 'lavender';
  selected: boolean;
  onSelect: () => void;
  children?: ReactNode;
};

export function PaymentOptionCard({ letter, title, description, icon, iconTone, selected, onSelect, children }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        selected
          ? { backgroundColor: colors.surfaceSelected, borderColor: colors.borderSelected, borderWidth: borders.selected }
          : { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault, borderWidth: borders.hairline },
      ]}
    >
      <Pressable
        onPress={onSelect}
        accessibilityRole="radio"
        aria-checked={selected}
        accessibilityLabel={`Option ${letter}: ${title}. ${description}`}
        style={styles.head}
      >
        <IconTile icon={icon} tone={selected && iconTone === 'peach' ? 'card' : iconTone} size={38} iconSize={20} />
        <View style={styles.flex}>
          <AppText variant="cardHeading">{`${letter}  ${title}`}</AppText>
          <AppText variant="caption" color="textSecondary">
            {description}
          </AppText>
        </View>
        <RadioIndicator selected={selected} />
      </Pressable>
      {children}
    </View>
  );
}

type RowProps = { label: string; icon: LucideIcon; selected: boolean; onSelect: () => void };

export function MethodRow({ label, icon, selected, onSelect }: RowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceCard, borderColor: selected ? colors.borderSelected : colors.borderDefault },
        selected && { borderWidth: borders.selected },
        pressed && { opacity: 0.9 },
      ]}
    >
      <Icon icon={icon} size={18} color="actionPrimaryText" />
      <AppText variant="bodySmall" weight="bold" style={styles.flex}>
        {label}
      </AppText>
      <RadioIndicator selected={selected} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.reassurance, padding: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flex: { flex: 1, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 13,
    borderWidth: borders.hairline,
  },
});
