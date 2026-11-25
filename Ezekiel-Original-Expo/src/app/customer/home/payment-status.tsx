/**
 * Figma "Payment / Uncertain network outcome" (32:7952).
 *
 * Shown when the payment request timed out and its outcome is unknown. The
 * only action is to CHECK the existing payment — starting another payment is
 * deliberately impossible from here to prevent double charges.
 */
import { Redirect, router } from 'expo-router';
import { ExternalLink, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SupportLink } from '@/components/layout/SupportLink';
import { NoticeBanner } from '@/components/refill/NoticeBanner';
import { OrderSummaryCard } from '@/components/refill/OrderSummaryCard';
import { AppText, Button, Card } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { usePlaceOrder } from '@/hooks/usePlaceOrder';
import { checkPaymentStatus } from '@/services/paymentService';
import { mapBackendOrderToFrontend, useOrdersStore } from '@/store/ordersStore';
import { useRefillQuote, useRefillStore, useSelectedMerchant } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';

const METHOD_LABEL = { card: 'Card', bank_transfer: 'Bank transfer', ussd: 'USSD', mobile_money: 'Mobile money' } as const;

export default function PaymentStatusScreen() {
  const merchant = useSelectedMerchant();
  const quote = useRefillQuote();
  const address = useRefillStore((s) => s.address);
  // Captured once: the checkout is cleared when the order is placed, and this
  // screen must not redirect while it animates away.
  const [reference] = useState(() => useRefillStore.getState().paymentReference);
  const [pendingOrderId] = useState(() => useRefillStore.getState().pendingOrderId);
  const [authorizationUrl] = useState(() => useRefillStore.getState().paymentAuthorizationUrl);
  const onlineMethod = useRefillStore((s) => s.onlineMethod);
  const setPayment = useRefillStore((s) => s.setPayment);
  const resetFlow = useRefillStore((s) => s.resetFlow);
  const token = useSessionStore((s) => s.token);
  const live = !ENV.useMocks && !isDemoSessionToken(token);

  const placeOrder = usePlaceOrder();
  const [checking, setChecking] = useState(false);
  const [stillUnknown, setStillUnknown] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!reference) return <Redirect href="/customer/home" />;

  const onCheck = async () => {
    setChecking(true);
    try {
      const result = await checkPaymentStatus(reference);
      setPayment(result.reference, result.status);
      if (result.status === 'unknown') {
        setStillUnknown(true);
        return;
      }
      if (result.status === 'failed') {
        setStillUnknown(false);
        setFailed(true);
        return;
      }
      if (live) {
        const orderId = result.orderId ?? pendingOrderId;
        if (result.order) {
          useOrdersStore.getState().upsertOrder(mapBackendOrderToFrontend(result.order));
        } else if (orderId) {
          await useOrdersStore.getState().fetchOrder(orderId).catch(() => undefined);
        }
        resetFlow();
        router.dismissAll();
        if (orderId) {
          router.navigate({ pathname: '/customer/orders/[orderId]', params: { orderId, placed: '1' } });
        } else {
          router.navigate('/customer/orders');
        }
        return;
      }
      placeOrder(result.reference, result.status);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Screen>
      <PageHeader title="Payment method" demo progress={{ step: 4, total: 4 }} onBack={() => router.navigate('/customer/home')} />
      <View style={styles.message}>
        <AppText variant="refillTitle" accessibilityRole="header">
          {authorizationUrl ? 'Complete your Paystack payment' : 'Payment status unknown'}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          Keep this reference while we confirm the outcome.
        </AppText>
      </View>

      <NoticeBanner
        icon={WifiOff}
        title={authorizationUrl ? 'Finish checkout, then verify status.' : 'We couldn’t confirm your payment status. Don’t pay again yet.'}
        body={
          stillUnknown
            ? 'Still no confirmation. Your reference is kept; check again shortly or contact support. This is not confirmation of payment or failure.'
            : authorizationUrl
              ? 'If Paystack didn’t open automatically, tap "Open Paystack checkout" below. After paying, tap "Check payment status".'
              : 'A weak connection interrupted the status check. Your order and payment reference are retained; this is not confirmation of payment or failure.'
        }
      />

      <Card radius={18} style={styles.reference}>
        <AppText variant="eyebrow" color="textSecondary">
          {live ? 'Order / payment reference' : 'Demo order / payment reference'}
        </AppText>
        <AppText variant="sectionTitle" selectable accessibilityLabel={`Reference ${reference.split('').join(' ')}`}>
          {reference}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {live
            ? `Pay Online · ${METHOD_LABEL[onlineMethod]} via Paystack.`
            : `Pay Online · ${METHOD_LABEL[onlineMethod]} (demo). Outcome unknown; no live payment was made in this design.`}
        </AppText>
      </Card>

      {failed ? (
        <>
          <NoticeBanner
            icon={WifiOff}
            title="Payment not completed"
            body="The provider confirmed this payment did not go through, so you weren’t charged. You can choose a payment method again."
          />
          <Button
            label="Choose payment method"
            onPress={() => {
              setPayment(reference, 'failed');
              router.replace('/customer/home/payment');
            }}
          />
        </>
      ) : (
        <>
          {authorizationUrl ? (
            <Button
              label="Open Paystack checkout"
              variant="secondary"
              icon={ExternalLink}
              onPress={() => Linking.openURL(authorizationUrl).catch(() => undefined)}
            />
          ) : null}
          <Button label="Check payment status" onPress={onCheck} loading={checking} />
        </>
      )}
      <AppText variant="micro" color="textSecondary" align="center">
        Check the existing payment only. Don’t start another payment while the outcome is unknown.
      </AppText>
      <SupportLink />

      <OrderSummaryCard merchant={merchant} quote={quote} address={address} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { gap: 4 },
  reference: { gap: 6 },
});
