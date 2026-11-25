/**
 * Order detail & live tracking. Layout follows Figma "Customer and merchant
 * match" (4:2460) — Orders tab active — extended with the delivery timeline
 * and the actions for each status (call, cancel, rate, re-order).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { BadgeCheck, CircleCheck, KeyRound, MapPin, Phone, RotateCcw, Star, Store, Truck, XCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SampleMap } from '@/components/map/SampleMap';
import { OrderStatusBadge, OrderTimeline } from '@/components/order/OrderStatus';
import { AppText, Button, Card, Divider, Icon, IconTile, PriceRow } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { fetchMerchantById, getMerchantById } from '@/services/merchantService';
import { ACTIVE, CANCELLABLE, useOrder, useOrdersStore } from '@/store/ordersStore';
import { useRefillStore } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';
import { borders, radii, useTheme } from '@/theme';
import type { Merchant, OrderStatus } from '@/types/domain';
import { formatDate } from '@/utils/dates';
import { formatEta, formatKg, formatNaira } from '@/utils/format';

const HEADINGS: Record<OrderStatus, { title: string; body: string }> = {
  placed: { title: 'You’re in good hands.', body: 'Waiting for the merchant to accept your refill.' },
  accepted: { title: 'You’re in good hands.', body: 'A verified merchant, right in your neighborhood.' },
  on_the_way: { title: 'Your refill is on the way.', body: 'Keep your phone close — the rider may call.' },
  delivered: { title: 'Delivered. Happy cooking!', body: 'Thanks for ordering with Gas Deck.' },
  cancelled: { title: 'Order cancelled.', body: 'You haven’t been charged for this order.' },
  declined: { title: 'Merchant couldn’t take this order.', body: 'You haven’t been charged. Try another merchant.' },
};

export default function OrderDetailScreen() {
  const { colors } = useTheme();
  const { orderId, placed } = useLocalSearchParams<{ orderId: string; placed?: string }>();
  const order = useOrder(orderId);
  const fetchOrder = useOrdersStore((s) => s.fetchOrder);
  const token = useSessionStore((s) => s.token);
  const setKg = useRefillStore((s) => s.setKg);
  const [callError, setCallError] = useState<string | null>(null);
  const [fetchedMerchant, setFetchedMerchant] = useState<Merchant | undefined>(undefined);
  const live = !ENV.useMocks && !isDemoSessionToken(token);

  useEffect(() => {
    if (!live || !orderId) return;
    void fetchOrder(orderId).catch(() => undefined);
  }, [fetchOrder, live, orderId]);

  const activeStatus = order ? ACTIVE.includes(order.status) : false;
  useEffect(() => {
    if (!live || !orderId || !activeStatus) return;
    const id = setInterval(() => {
      void fetchOrder(orderId).catch(() => undefined);
    }, 8_000);
    return () => clearInterval(id);
  }, [activeStatus, fetchOrder, live, orderId]);

  const merchantId = order?.merchantId;
  useEffect(() => {
    if (!live || !merchantId || getMerchantById(merchantId)) return;
    void fetchMerchantById(merchantId).then((m) => {
      if (m) setFetchedMerchant(m);
    });
  }, [live, merchantId]);

  if (!order) return <Redirect href="/customer/orders" />;

  const merchant = getMerchantById(order.merchantId) ?? fetchedMerchant;
  const heading = HEADINGS[order.status];
  const active = ACTIVE.includes(order.status);
  const justPlaced = placed === '1' && order.status === 'placed';

  const callMerchant = async () => {
    setCallError(null);
    const url = `tel:${order.merchantPhone}`;
    try {
      if (!(await Linking.canOpenURL(url))) throw new Error('unsupported');
      await Linking.openURL(url);
    } catch {
      setCallError('Calling isn’t available on this device.');
    }
  };

  const reorder = () => {
    setKg(order.kg);
    router.navigate('/customer/home/scanning');
  };

  return (
    <Screen>
      <PageHeader title="Your gas merchant" onBack={() => router.navigate('/customer/orders')} />

      {justPlaced ? (
        <Card tone="success" radius={radii.reassurance} style={styles.row}>
          <Icon icon={CircleCheck} size={22} color="statusSuccessContent" />
          <View style={styles.flex}>
            <AppText variant="bodySmall" weight="extraBold" color="statusSuccessContent">
              {order.paymentMethod === 'delivery' ? 'Order placed · pay on delivery' : 'Payment confirmed · order placed'}
            </AppText>
            <AppText variant="micro" color="textSecondary">
              {live
                ? 'We’ve notified the merchant. Follow live progress below.'
                : 'Demo order — no real charge, transfer or delivery.'}
            </AppText>
          </View>
        </Card>
      ) : null}

      <View style={styles.message}>
        <AppText variant="matchingHeading" accessibilityRole="header" accessibilityLiveRegion="polite">
          {heading.title}
        </AppText>
        <AppText variant="body" color="textSecondary">
          {heading.body}
        </AppText>
      </View>

      <View style={[styles.matchCard, { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault }]}>
        {active ? (
          <SampleMap
            height={135}
            attachedBottom
            showDisclosure={false}
            showPlaceLabels={false}
            customerLabel=""
            store={{ x: 66, y: 37 }}
            customer={{ x: 281, y: 101 }}
            route={[
              { x: 66, y: 56 },
              { x: 66, y: 66 },
              { x: 168, y: 66 },
              { x: 168, y: 101 },
              { x: 262, y: 101 },
            ]}
            chip={{ x: 213, y: 14, label: merchant ? `${merchant.distanceKm} km away` : 'Nearby' }}
          />
        ) : null}
        <View style={styles.matchBody}>
          <View style={styles.identity}>
            <IconTile icon={Store} tone="lavender" size={42} iconSize={22} />
            <View style={styles.flex}>
              <AppText variant="merchantIdentity">{order.merchantName}</AppText>
              <View style={styles.rating}>
                <Icon icon={Star} size={12} color="illustrationCoral" />
                <AppText variant="micro" color="textSecondary">
                  {merchant
                    ? `${merchant.rating} (${merchant.reviewCount})${live ? '' : ' · sample rating'}`
                    : 'Verified merchant'}
                </AppText>
              </View>
            </View>
            <View accessible accessibilityLabel="Verified merchant">
              <Icon icon={BadgeCheck} size={24} color="actionPrimaryText" />
            </View>
          </View>
          {active ? (
            <View style={[styles.eta, { backgroundColor: colors.surfaceSelected }]}>
              <Icon icon={Truck} size={18} color="actionPrimaryText" />
              <AppText variant="bodySmall" weight="extraBold" color="actionPrimaryText">
                {formatEta(order.etaMinutes)}
              </AppText>
              <AppText variant="micro" color="actionPrimaryText">
                estimated delivery
              </AppText>
            </View>
          ) : null}
          {active ? <Button label="Call merchant" variant="secondary" icon={Phone} onPress={callMerchant} /> : null}
          {callError ? (
            <AppText variant="caption" color="textSecondary" accessibilityRole="alert">
              {callError}
            </AppText>
          ) : null}
        </View>
      </View>

      {active && order.completionPin ? (
        <Card tone="selected" radius={radii.reassurance} style={styles.row}>
          <IconTile icon={KeyRound} tone="card" size={40} iconSize={20} />
          <View style={styles.flex}>
            <AppText variant="eyebrow" color="textSecondary">
              Delivery completion PIN
            </AppText>
            <AppText variant="merchantMetric" selectable accessibilityLabel={`Completion PIN ${order.completionPin.split('').join(' ')}`}>
              {order.completionPin}
            </AppText>
            <AppText variant="micro" color="textSecondary">
              Share this 6-digit PIN with the merchant or rider only when your gas refill arrives.
            </AppText>
          </View>
        </Card>
      ) : null}

      {order.status === 'cancelled' || order.status === 'declined' ? (
        <Card tone="notice" radius={radii.reassurance} style={styles.row}>
          <Icon icon={XCircle} size={20} color="illustrationCoral" />
          <AppText variant="caption" style={styles.flex}>
            {order.cancelReason ? `Reason: ${order.cancelReason}` : STATUS_FALLBACK}
          </AppText>
        </Card>
      ) : (
        <Card radius={radii.reassurance}>
          <View style={styles.trackHead}>
            <AppText variant="cardHeading">Delivery progress</AppText>
            <OrderStatusBadge status={order.status} />
          </View>
          <OrderTimeline order={order} />
        </Card>
      )}

      <View style={styles.refill}>
        <View style={styles.refillHead}>
          <AppText variant="cardHeading">Your refill</AppText>
          <AppText variant="micro" color="textSecondary">
            {`#${order.reference} · ${formatDate(order.createdAt)}`}
          </AppText>
        </View>
        <PriceRow label={`${formatKg(order.kg)} LPG refill`} value={formatNaira(order.subtotal)} />
        <PriceRow label="Delivery" value={formatNaira(order.deliveryFee)} />
        {order.serviceFee ? <PriceRow label="Service fee" value={formatNaira(order.serviceFee)} /> : null}
        <View style={styles.total} accessible accessibilityLabel={`Total ${formatNaira(order.total)}`}>
          <AppText variant="bodySmall" weight="extraBold">
            {order.paymentStatus === 'confirmed' ? 'Total paid' : 'Total to pay'}
          </AppText>
          <AppText variant="matchTotal">{formatNaira(order.total)}</AppText>
        </View>
        <AppText variant="micro" color="textSecondary">
          {order.paymentMethod === 'delivery' ? 'Pay on delivery (cash or transfer to the merchant)' : 'Paid online'}
        </AppText>
        <Divider />
        <View style={styles.address}>
          <Icon icon={MapPin} size={16} color="actionPrimaryText" />
          <AppText variant="caption" color="textSecondary" style={styles.flex}>
            {order.landmarkNote ? `${order.address} · ${order.landmarkNote}` : order.address}
          </AppText>
        </View>
      </View>

      {order.status === 'delivered' && !order.rating ? (
        <Button label="Rate your merchant" icon={Star} onPress={() => router.push({ pathname: '/customer/orders/rate', params: { orderId: order.id } })} />
      ) : null}
      {order.rating ? (
        <Card tone="selected" radius={radii.reassurance} style={styles.row}>
          <Icon icon={Star} size={18} color="actionPrimaryText" />
          <AppText variant="caption" style={styles.flex}>
            {`You rated this ${order.rating.stars}/5${order.rating.comment ? ` — “${order.rating.comment}”` : ''}`}
          </AppText>
        </Card>
      ) : null}
      {!active ? <Button label="Order this again" variant={order.rating || order.status !== 'delivered' ? 'primary' : 'secondary'} icon={RotateCcw} onPress={reorder} /> : null}
      {CANCELLABLE.includes(order.status) ? (
        <Button label="Cancel order" variant="ghost" icon={null} onPress={() => router.push({ pathname: '/customer/orders/cancel', params: { orderId: order.id } })} />
      ) : null}
    </Screen>
  );
}

const STATUS_FALLBACK = 'This order was not completed.';

const styles = StyleSheet.create({
  message: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  matchCard: { borderRadius: radii.card, borderWidth: borders.hairline, overflow: 'hidden' },
  matchBody: { padding: 16, gap: 14 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eta: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12 },
  trackHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  refill: { gap: 9 },
  refillHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  address: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
