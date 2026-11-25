/**
 * Selectable support option on the Help page: icon tile, title, detail line
 * (e.g. the phone number) and a trailing action hint with a chevron.
 * Built from the existing card recipe (radius 18, 1 px border, 14 px padding).
 */
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { borders, radii, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { IconTile } from '../ui/Misc';

type Props = {
  icon: LucideIcon;
  tone: 'lavender' | 'success' | 'peach';
  title: string;
  /** Primary detail, e.g. "+234 800 000 0000". */
  detail: string;
  /** Secondary line, e.g. opening hours. */
  caption?: string;
  /** Short verb shown at the end, e.g. "Call". */
  actionLabel: string;
  onPress: () => void;
  accessibilityHint: string;
  /** Emphasised option (the AI chat) gets the selected-violet outline. */
  featured?: boolean;
};

export function HelpOption({ icon, tone, title, detail, caption, actionLabel, onPress, accessibilityHint, featured = false }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: featured ? colors.surfaceSelected : colors.surfaceCard,
          borderColor: featured ? colors.borderSelected : colors.borderDefault,
          borderWidth: featured ? borders.selected : borders.hairline,
        },
        pressed && styles.pressed,
      ]}
    >
      <IconTile icon={icon} tone={featured ? 'lavender' : tone} size={44} iconSize={22} />
      <View style={styles.text}>
        <AppText variant="body" weight="extraBold">
          {title}
        </AppText>
        <AppText variant="bodySmall" weight="semiBold" color={featured ? 'textSecondary' : 'actionPrimaryText'} selectable={!featured}>
          {detail}
        </AppText>
        {caption ? (
          <AppText variant="micro" color="textSecondary">
            {caption}
          </AppText>
        ) : null}
      </View>
      <View style={styles.action}>
        <AppText variant="caption" weight="bold" color="actionPrimaryText">
          {actionLabel}
        </AppText>
        <Icon icon={ChevronRight} size={16} color="actionPrimaryText" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.reassurance, minHeight: 76 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  text: { flex: 1, gap: 2 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
