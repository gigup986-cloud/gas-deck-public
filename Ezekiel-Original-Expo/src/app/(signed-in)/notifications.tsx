/**
 * Notification inbox (bell icon on both dashboards). Order status changes
 * land here; tapping one opens the related order.
 */
import { router, type Href } from 'expo-router';
import { Bell, BellOff } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Card, IconTile } from '@/components/ui';
import { useNotificationsStore } from '@/store/notificationsStore';
import { radii, useTheme } from '@/theme';
import { formatRelative } from '@/utils/dates';

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const items = useNotificationsStore((s) => s.items);
  const fetchNotifications = useNotificationsStore((s) => s.fetchNotifications);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);
  const unread = items.some((n) => !n.read);

  useEffect(() => {
    fetchNotifications().catch(() => undefined);
  }, [fetchNotifications]);

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Notifications" />
      <View style={styles.headRow}>
        <AppText variant="refillTitle" accessibilityRole="header">
          Updates
        </AppText>
        {unread ? (
          <Pressable onPress={markAllRead} accessibilityRole="button" hitSlop={8}>
            <AppText variant="caption" weight="bold" color="actionPrimaryText">
              Mark all as read
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {items.length === 0 ? (
        <Card tone="selected" radius={18} style={styles.empty}>
          <IconTile icon={BellOff} tone="card" />
          <AppText variant="caption" color="textSecondary" style={styles.flex}>
            No notifications yet. Order updates will appear here.
          </AppText>
        </Card>
      ) : (
        items.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => {
              markRead(n.id);
              if (n.href) router.push(n.href as Href);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}. ${n.body}`}
            style={({ pressed }) => [
              styles.item,
              { backgroundColor: n.read ? colors.surfaceCard : colors.surfaceSelected, borderColor: colors.borderDefault },
              pressed && { opacity: 0.9 },
            ]}
          >
            <IconTile icon={Bell} tone={n.read ? 'card' : 'lavender'} size={38} iconSize={18} />
            <View style={styles.flex}>
              <View style={styles.titleRow}>
                <AppText variant="bodySmall" weight="extraBold" style={styles.flex}>
                  {n.title}
                </AppText>
                <AppText variant="micro" color="textSecondary">
                  {formatRelative(n.at)}
                </AppText>
              </View>
              <AppText variant="caption" color="textSecondary">
                {n.body}
              </AppText>
            </View>
            {!n.read ? <View style={[styles.dot, { backgroundColor: colors.actionPrimary }]} /> : null}
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  item: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radii.reassurance, borderWidth: 1, alignItems: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
