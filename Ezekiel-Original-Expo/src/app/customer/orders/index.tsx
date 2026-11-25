/**
 * Orders — active and past refills from the orders store. Not in the Figma
 * file; uses the dashboard's "Your last refill" row recipe.
 */
import { router } from 'expo-router';
import { PackageCheck, Truck } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { OrderStatusBadge } from '@/components/order/OrderStatus';
import { AppText, Button, Card, Icon } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { ACTIVE, useOrdersStore } from '@/store/ordersStore';
import { useSessionStore } from '@/store/sessionStore';
import type { Order } from '@/types/domain';
import { formatDate } from '@/utils/dates';
import { formatKg, formatNaira } from '@/utils/format';

function OrderRow({ order }: { order: Order }) {
  const active = ACTIVE.includes(order.status);
  return (
    <Pressable
      onPress={() => router.push(`/customer/orders/${order.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.reference}, ${formatKg(order.kg)} refill from ${order.merchantName}, ${order.status.replace(/_/g, ' ')}`}
    >
      <Card style={styles.row} radius={18}>
        <Icon icon={active ? Truck : PackageCheck} size={24} color="actionPrimaryText" />
        <View style={styles.flex}>
          <AppText variant="bodySmall" weight="extraBold">
            {`${formatKg(order.kg)} refill · ${formatNaira(order.total)}`}
          </AppText>
          <AppText variant="micro" color="textSecondary">
            {`${order.merchantName} · ${formatDate(order.createdAt)}`}
          </AppText>
        </View>
        <OrderStatusBadge status={order.status} />
      </Card>
    </Pressable>
  );
}

export default function OrdersScreen() {
  const orders = useOrdersStore((s) => s.orders);
  const fetchOrders = useOrdersStore((s) => s.fetchOrders);
  const token = useSessionStore((s) => s.token);
  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const past = orders.filter((o) => !ACTIVE.includes(o.status));

  useEffect(() => {
    if (ENV.useMocks || isDemoSessionToken(token)) return;
    void fetchOrders().catch(() => undefined);
    const id = setInterval(() => {
      void fetchOrders().catch(() => undefined);
    }, 10_000);
    return () => clearInterval(id);
  }, [fetchOrders, token]);

  return (
    <Screen>
      <AppText variant="refillTitle" accessibilityRole="header" style={styles.title}>
        Orders
      </AppText>

      <AppText variant="sectionTitle">Active</AppText>
      {active.length ? (
        active.map((o) => <OrderRow key={o.id} order={o} />)
      ) : (
        <Card tone="selected" radius={18} style={styles.empty}>
          <AppText variant="caption" color="textSecondary">
            No active orders. Running low? Order a refill in under a minute.
          </AppText>
          <Button label="Order a refill" onPress={() => router.navigate('/customer/home')} />
        </Card>
      )}

      <AppText variant="sectionTitle">Past refills</AppText>
      {past.length ? (
        past.map((o) => <OrderRow key={o.id} order={o} />)
      ) : (
        <AppText variant="caption" color="textSecondary">
          Completed and cancelled orders appear here.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1, gap: 2 },
  empty: { gap: 12 },
});
