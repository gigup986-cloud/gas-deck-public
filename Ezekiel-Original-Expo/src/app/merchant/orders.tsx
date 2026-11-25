/**
 * Merchant › Orders — in-progress orders (with the next delivery action)
 * and completed history. Not in the Figma file; uses the incoming-order card.
 */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { IncomingOrderCard } from '@/components/merchant/IncomingOrderCard';
import { AppText, Card, OptionButton } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { useMerchantStore } from '@/store/merchantStore';
import { useSessionStore } from '@/store/sessionStore';
import { callPhone } from '@/utils/linking';

type Tab = 'active' | 'completed';

export default function MerchantOrdersScreen() {
  const orders = useMerchantStore((s) => s.orders);
  const advance = useMerchantStore((s) => s.advance);
  const acceptRemote = useMerchantStore((s) => s.acceptRemote);
  const dispatchRemote = useMerchantStore((s) => s.dispatchRemote);
  const deliverWithPinRemote = useMerchantStore((s) => s.deliverWithPinRemote);
  const refreshOrdersAndEarnings = useMerchantStore((s) => s.refreshOrdersAndEarnings);
  const token = useSessionStore((s) => s.token);
  const live = !ENV.useMocks && !isDemoSessionToken(token);

  const [tab, setTab] = useState<Tab>('active');
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!live) return;
    void refreshOrdersAndEarnings().catch(() => undefined);
    const id = setInterval(() => {
      void refreshOrdersAndEarnings().catch(() => undefined);
    }, 10_000);
    return () => clearInterval(id);
  }, [live, refreshOrdersAndEarnings]);

  const active = orders.filter((o) => ['placed', 'accepted', 'on_the_way'].includes(o.status));
  const completed = orders.filter((o) => ['delivered', 'declined', 'cancelled'].includes(o.status));
  const list = tab === 'active' ? active : completed;

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setNotice(null);
    setBusyId(id);
    try {
      await fn();
    } catch (e) {
      setNotice(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not update order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen>
      <AppText variant="refillTitle" accessibilityRole="header" style={styles.title}>
        Orders
      </AppText>
      <View style={styles.tabs} accessibilityRole="tablist">
        <OptionButton role="tab" label={`Active (${active.length})`} selected={tab === 'active'} onPress={() => setTab('active')} />
        <OptionButton role="tab" label={`Completed (${completed.length})`} selected={tab === 'completed'} onPress={() => setTab('completed')} />
      </View>
      {notice ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {notice}
        </AppText>
      ) : null}

      {list.length ? (
        list.map((o) => (
          <IncomingOrderCard
            key={o.id}
            order={o}
            busy={busyId === o.id}
            onAccept={
              o.status === 'placed'
                ? () => (live ? runAction(o.id, () => acceptRemote(o.id)) : router.navigate('/merchant/home'))
                : undefined
            }
            onDecline={o.status === 'placed' ? () => router.push({ pathname: '/merchant/home/decline', params: { orderId: o.id } }) : undefined}
            onAdvance={
              o.status === 'accepted'
                ? () => (live ? runAction(o.id, () => dispatchRemote(o.id)) : advance(o.id))
                : !live && o.status === 'on_the_way'
                  ? () => advance(o.id)
                  : undefined
            }
            onDeliverWithPin={
              live && o.status === 'on_the_way'
                ? async (pin) => {
                    setBusyId(o.id);
                    try {
                      await deliverWithPinRemote(o.id, pin);
                    } finally {
                      setBusyId(null);
                    }
                  }
                : undefined
            }
            onCall={async () => {
              setNotice(null);
              if (!(await callPhone(o.customerPhone))) setNotice('Calling isn’t available on this device.');
            }}
          />
        ))
      ) : (
        <Card tone="selected" radius={18}>
          <AppText variant="caption" color="textSecondary">
            {tab === 'active' ? 'No orders in progress. Accept a new request on Home.' : 'Delivered and declined orders will appear here.'}
          </AppText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  tabs: { flexDirection: 'row', gap: 8 },
});
