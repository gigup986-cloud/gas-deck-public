/**
 * Figma: "Customer dashboard" (4:2274).
 */
import { router } from 'expo-router';
import { Bell, PackageCheck, ShieldCheck } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FlameLogo } from '@/components/brand/Logo';
import { Screen } from '@/components/layout/Screen';
import { AddressCard } from '@/components/refill/AddressCard';
import { RefillBuilder } from '@/components/refill/RefillBuilder';
import { AppText, Badge, Icon, IconButton, IconTile } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { requestDiscoveryLocation } from '@/services/locationService';
import { useAddressStore } from '@/store/addressStore';
import { useNotificationsStore, useUnreadCount } from '@/store/notificationsStore';
import { useOrdersStore } from '@/store/ordersStore';
import { useRefillStore } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';
import { radii, useTheme } from '@/theme';
import { formatDate } from '@/utils/dates';
import { firstNameOf, formatKg, formatNaira } from '@/utils/format';

export default function CustomerDashboard() {
  const { colors } = useTheme();
  const user = useSessionStore((s) => s.user);
  const token = useSessionStore((s) => s.token);
  const address = useRefillStore((s) => s.address);
  const last = useOrdersStore((s) => s.orders.find((o) => o.status === 'delivered'));
  const unread = useUnreadCount();

  useEffect(() => {
    if (ENV.useMocks || isDemoSessionToken(token)) return;
    void Promise.allSettled([
      useAddressStore.getState().fetchAddresses(),
      useOrdersStore.getState().fetchOrders(),
      useNotificationsStore.getState().fetchNotifications(),
    ]);
  }, [token]);

  // Ask for device location right after sign-in so nearby discovery can start
  // with real coordinates. Denials are stored and surfaced as manual fallback.
  useEffect(() => {
    if (ENV.useMocks || isDemoSessionToken(token) || user?.role !== 'customer') return;
    void requestDiscoveryLocation()
      .then((location) => useRefillStore.getState().setDeviceLocation(location))
      .catch((error: unknown) =>
        useRefillStore.getState().setDeviceLocation(null, error instanceof Error ? error.message : 'Location is unavailable.'),
      );
  }, [token, user?.role]);

  return (
    <Screen gap={22}>
      <View style={styles.header}>
        <FlameLogo />
        <View style={styles.greeting}>
          <AppText variant="eyebrow" color="textSecondary">
            Let’s get cooking
          </AppText>
          <AppText variant="greeting" accessibilityRole="header" numberOfLines={1}>
            {`Hi, ${firstNameOf(user?.fullName ?? 'there')} 👋`}
          </AppText>
        </View>
        <View>
          <IconButton
            icon={Bell}
            onPress={() => router.push('/notifications')}
            accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          />
          {unread ? <View style={[styles.unreadDot, { backgroundColor: colors.illustrationCoral, borderColor: colors.surfaceApp }]} /> : null}
        </View>
      </View>

      <AddressCard
        address={address}
        eyebrow="deliver"
        action="chevron"
        onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })}
      />

      <RefillBuilder onFindMerchant={() => router.push('/customer/home/scanning')} />

      <View style={[styles.reassurance, { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault }]}>
        <IconTile icon={ShieldCheck} tone="success" />
        <View style={styles.flex}>
          <AppText variant="body" weight="extraBold">
            Quality gas. Trusted hands.
          </AppText>
          <AppText variant="micro" color="textSecondary">
            Verified merchants and sealed delivery.
          </AppText>
        </View>
      </View>

      <View style={styles.lastOrder}>
        <View style={styles.sectionHeading}>
          <AppText variant="sectionTitle" accessibilityRole="header">
            Your last refill
          </AppText>
          <Pressable onPress={() => router.navigate('/customer/orders')} accessibilityRole="link" hitSlop={8}>
            <AppText variant="bodySmall" weight="bold" color="actionPrimaryText">
              View orders
            </AppText>
          </Pressable>
        </View>
        {last ? (
          <Pressable
            onPress={() => router.push(`/customer/orders/${last.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${formatKg(last.kg)} refill, ${formatNaira(last.total)}, from ${last.merchantName} on ${formatDate(last.createdAt)}. Delivered.`}
            style={styles.recent}
          >
            <Icon icon={PackageCheck} size={24} color="actionPrimaryText" />
            <View style={styles.flex}>
              <AppText variant="bodySmall" weight="extraBold">
                {`${formatKg(last.kg)} refill · ${formatNaira(last.total)}`}
              </AppText>
              <AppText variant="micro" color="textSecondary">
                {`${last.merchantName} · ${formatDate(last.createdAt)}`}
              </AppText>
            </View>
            <Badge label="Delivered" tone="success" />
          </Pressable>
        ) : (
          <AppText variant="caption" color="textSecondary">
            No refills yet. Your first order will show here.
          </AppText>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 2 },
  greeting: { flex: 1 },
  reassurance: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.reassurance, borderWidth: 1 },
  flex: { flex: 1, gap: 2 },
  lastOrder: { gap: 10 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unreadDot: { position: 'absolute', top: -2, right: -2, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
