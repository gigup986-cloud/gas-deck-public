/**
 * Figma: "Merchant dashboard" (4:2368), driven by the merchant store.
 */
import { router } from 'expo-router';
import { Bell, Clock, Warehouse } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FlameLogo } from '@/components/brand/Logo';
import { Screen } from '@/components/layout/Screen';
import { IncomingOrderCard } from '@/components/merchant/IncomingOrderCard';
import { AppText, Badge, Card, Icon, Toggle } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { summariseToday, useMerchantStore } from '@/store/merchantStore';
import { useNotificationsStore, useUnreadCount } from '@/store/notificationsStore';
import { useSessionStore } from '@/store/sessionStore';
import { radii, spacing, useTheme } from '@/theme';
import { formatNaira } from '@/utils/format';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export default function MerchantDashboard() {
  const { colors } = useTheme();
  const profile = useMerchantStore((s) => s.profile);
  const open = useMerchantStore((s) => s.open);
  const setOpenRemote = useMerchantStore((s) => s.setOpenRemote);
  const stock = useMerchantStore((s) => s.stock);
  const orders = useMerchantStore((s) => s.orders);
  const earnings = useMerchantStore((s) => s.earnings);
  const acceptRemote = useMerchantStore((s) => s.acceptRemote);
  const loadBackendMerchant = useMerchantStore((s) => s.loadBackendMerchant);
  const refreshOrdersAndEarnings = useMerchantStore((s) => s.refreshOrdersAndEarnings);
  const token = useSessionStore((s) => s.token);
  const unread = useUnreadCount();
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const live = !ENV.useMocks && !isDemoSessionToken(token);

  useEffect(() => {
    if (!live) return;
    void Promise.allSettled([
      loadBackendMerchant(),
      useNotificationsStore.getState().fetchNotifications(),
    ]);
    const id = setInterval(() => {
      void refreshOrdersAndEarnings().catch(() => undefined);
    }, 10_000);
    return () => clearInterval(id);
  }, [live, loadBackendMerchant, refreshOrdersAndEarnings]);

  const newOrders = orders.filter((o) => o.status === 'placed');
  const today = summariseToday(earnings);
  const now = new Date();
  const dateLabel = `${now.getDate()} ${MONTHS[now.getMonth()]}`;

  const onToggleOpen = async (next: boolean) => {
    setActionError(null);
    try {
      await setOpenRemote(next);
    } catch (e) {
      await setOpenRemote(!next).catch(() => undefined);
      setActionError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not update availability.');
    }
  };

  const onAccept = async (id: string) => {
    setActionError(null);
    setAcceptingId(id);
    try {
      if (!live) {
        await new Promise((r) => setTimeout(r, 700));
      }
      await acceptRemote(id);
    } catch (e) {
      setActionError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not accept this order.');
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <Screen gap={22}>
      <View style={styles.header}>
        <FlameLogo />
        <View style={styles.flex}>
          <AppText variant="eyebrow" color="textSecondary">
            Merchant workspace
          </AppText>
          <AppText variant="merchantIdentity" accessibilityRole="header" numberOfLines={1}>
            {profile?.businessName ?? 'Your business'}
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push('/notifications')}
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          hitSlop={10}
        >
          <Icon icon={Bell} size={22} />
          {unread ? <View style={[styles.unreadDot, { backgroundColor: colors.illustrationCoral, borderColor: colors.surfaceApp }]} /> : null}
        </Pressable>
      </View>

      {profile?.verification === 'pending' ? (
        <Card tone="notice" radius={radii.reassurance} style={styles.row}>
          <Icon icon={Clock} size={20} color="illustrationCoral" />
          <View style={styles.flex}>
            <AppText variant="bodySmall" weight="extraBold">
              Verification pending
            </AppText>
            <AppText variant="micro" color="textSecondary">
              Gas Deck is checking your business details. You’ll appear to customers once you’re verified.
            </AppText>
          </View>
        </Card>
      ) : null}

      <View
        style={[
          styles.availability,
          { backgroundColor: open ? colors.statusSuccessSurface : colors.surfaceCard, borderColor: colors.borderDefault, borderWidth: open ? 0 : 1 },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: open ? colors.statusSuccessContent : colors.textSecondary }]} />
        <View style={styles.flex}>
          <AppText variant="body" weight="extraBold" color={open ? 'statusSuccessContent' : 'textPrimary'}>
            {open ? 'You’re open for orders' : 'You’re closed for orders'}
          </AppText>
          <AppText variant="micro" color={open ? 'statusSuccessContent' : 'textSecondary'}>
            {open ? 'Customers nearby can find you.' : 'Customers won’t see you until you reopen.'}
          </AppText>
        </View>
        <Toggle value={open} onValueChange={onToggleOpen} accessibilityLabel="Open for orders" />
      </View>

      {actionError ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {actionError}
        </AppText>
      ) : null}

      <Pressable
        onPress={() => router.navigate('/merchant/earnings')}
        accessibilityRole="button"
        accessibilityLabel={`Today: ${formatNaira(today.todayTotal)} sales, ${today.delivered} delivered. Open earnings.`}
        style={[styles.summary, { backgroundColor: colors.surfaceMerchantSummary }]}
      >
        <View style={styles.between}>
          <AppText variant="bodySmall" weight="bold" style={{ color: colors.onMerchantSummary }}>
            Today at a glance
          </AppText>
          <AppText variant="micro" style={{ color: colors.summaryDate }}>
            {dateLabel}
          </AppText>
        </View>
        <View style={styles.metrics}>
          <View style={styles.flex}>
            <AppText variant="merchantMetric" style={{ color: colors.onMerchantSummary }}>
              {formatNaira(today.todayTotal)}
            </AppText>
            <AppText variant="micro" style={{ color: colors.summarySecondary }}>
              {today.changePct === null ? 'Sales today' : `Sales · ${today.changePct >= 0 ? '+' : ''}${today.changePct}% vs yesterday`}
            </AppText>
          </View>
          <View style={[styles.vDivider, { backgroundColor: colors.summaryDivider }]} />
          <View style={styles.delivered}>
            <AppText variant="merchantMetric" style={{ color: colors.onMerchantSummary }}>
              {String(today.delivered)}
            </AppText>
            <AppText variant="micro" style={{ color: colors.summarySecondary }}>
              Delivered
            </AppText>
          </View>
        </View>
      </Pressable>

      <View style={styles.section}>
        <View style={styles.between}>
          <AppText variant="sectionTitle" accessibilityRole="header">
            Incoming orders
          </AppText>
          <AppText variant="caption" weight="bold" color="actionPrimaryText">
            {newOrders.length ? `${newOrders.length} new request${newOrders.length > 1 ? 's' : ''}` : 'No new requests'}
          </AppText>
        </View>
        {newOrders.length ? (
          newOrders.map((o) => (
            <IncomingOrderCard
              key={o.id}
              order={o}
              busy={acceptingId === o.id}
              onAccept={() => onAccept(o.id)}
              onDecline={() => router.push({ pathname: '/merchant/home/decline', params: { orderId: o.id } })}
            />
          ))
        ) : (
          <Card radius={18}>
            <AppText variant="caption" color="textSecondary">
              No pending requests. Accepted orders are in the Orders tab.
            </AppText>
          </Card>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.between}>
          <AppText variant="sectionTitle" accessibilityRole="header">
            Your gas stock
          </AppText>
          <Pressable onPress={() => router.push('/merchant/home/stock')} accessibilityRole="button" accessibilityLabel="Manage stock and prices" hitSlop={8}>
            <AppText variant="caption" weight="bold" color="actionPrimaryText">
              Manage
            </AppText>
          </Pressable>
        </View>
        <Card radius={radii.reassurance} style={styles.row}>
          <Icon icon={Warehouse} size={24} color="actionPrimaryText" />
          <View style={styles.flex}>
            <AppText variant="bodySmall" weight="extraBold">
              {`${stock.availableKg} kg available`}
            </AppText>
            <AppText variant="micro" color="textSecondary">
              {`${stock.sizes.map((s) => `${s} kg`).join(', ')} refills · ${formatNaira(stock.pricePerKg)}/kg`}
            </AppText>
          </View>
          <Badge label={stock.inStock ? 'In stock' : 'Out of stock'} tone={stock.inStock ? 'success' : 'peach'} />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 2 },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  availability: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.reassurancePadding, borderRadius: radii.reassurance },
  dot: { width: 8, height: 8, borderRadius: 4 },
  summary: { borderRadius: radii.card, padding: spacing.merchantSummaryPadding, gap: 18 },
  metrics: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  vDivider: { width: 1, alignSelf: 'stretch' },
  delivered: { width: 90, gap: 2 },
  section: { gap: 12 },
  unreadDot: { position: 'absolute', top: -3, right: -3, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
});
