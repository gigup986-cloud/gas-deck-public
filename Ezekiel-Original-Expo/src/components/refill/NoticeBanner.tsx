/**
 * Peach notice used for the designed error/empty states:
 * "No sample merchants within 3 km", "Your search is saved",
 * "We couldn't confirm your payment status".
 */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { IconTile } from '../ui/Misc';

export function NoticeBanner({ icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.banner, { backgroundColor: colors.noticeSurface }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <IconTile icon={icon} tone="card" size={39} iconSize={20} />
      <View style={styles.text}>
        <AppText variant="bodySmall" weight="extraBold">
          {title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radii.reassurance },
  text: { flex: 1, gap: 2 },
});
