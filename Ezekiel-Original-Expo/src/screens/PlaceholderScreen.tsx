/**
 * Holding screen for tab destinations that exist in the navigation but have
 * no Figma design yet (Help, Merchant Orders, Earnings). Makes the gap
 * explicit instead of inventing a layout.
 */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Card, IconTile } from '@/components/ui';

export function PlaceholderScreen({ title, icon, body }: { title: string; icon: LucideIcon; body: string }) {
  return (
    <Screen>
      <AppText variant="refillTitle" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <Card tone="selected" radius={18} style={styles.card}>
        <IconTile icon={icon} tone="card" />
        <View style={styles.flex}>
          <AppText variant="bodySmall" weight="extraBold">
            Awaiting design
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {body}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
});
