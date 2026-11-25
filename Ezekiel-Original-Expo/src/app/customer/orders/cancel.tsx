/**
 * Cancel order — allowed until the rider leaves (placed / accepted).
 * Asks for a reason (helps merchants and ops) and confirms.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { MethodRow } from '@/components/refill/PaymentOption';
import { AppText, Button, Card, TextField } from '@/components/ui';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { CANCELLABLE, useOrder, useOrdersStore } from '@/store/ordersStore';
import { formatKg, formatNaira } from '@/utils/format';

const REASONS = ['Changed my mind', 'Wrong address or details', 'Found gas elsewhere', 'Taking too long', 'Other'] as const;

export default function CancelOrderScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const order = useOrder(orderId);
  const cancelOrderRemote = useOrdersStore((s) => s.cancelOrderRemote);
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const [other, setOther] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!order) return <Redirect href="/customer/orders" />;

  if (!CANCELLABLE.includes(order.status)) {
    return (
      <Screen edges={['top', 'bottom']}>
        <PageHeader title="Cancel order" />
        <Card tone="notice" radius={18}>
          <AppText variant="bodySmall">This order can’t be cancelled any more — the merchant has already accepted it. Call the merchant if something is wrong.</AppText>
        </Card>
        <Button label="Back to order" icon={null} onPress={() => router.back()} />
      </Screen>
    );
  }

  const onConfirm = async () => {
    if (!reason) {
      setError('Choose a reason.');
      return;
    }
    if (reason === 'Other' && other.trim().length < 3) {
      setError('Tell us briefly why.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await cancelOrderRemote(order.id, reason === 'Other' ? other.trim() : reason);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not cancel this order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Cancel order" />
      <AppText variant="refillTitle" accessibilityRole="header">
        Cancel this refill?
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {`${formatKg(order.kg)} from ${order.merchantName} · ${formatNaira(order.total)}. ${
          order.paymentStatus === 'confirmed' ? 'Your online payment will be refunded to the same method.' : 'You won’t be charged.'
        }`}
      </AppText>

      <View style={styles.reasons} accessibilityRole="radiogroup" accessibilityLabel="Reason for cancelling">
        {REASONS.map((r) => (
          <MethodRow key={r} label={r} icon={XCircle} selected={reason === r} onSelect={() => setReason(r)} />
        ))}
      </View>
      {reason === 'Other' ? <TextField label="Reason" value={other} onChangeText={setOther} maxLength={200} multiline /> : null}
      {error ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}

      <Button label="Cancel order" icon={null} onPress={onConfirm} loading={submitting} />
      <Button label="Keep my order" variant="secondary" icon={null} onPress={() => router.back()} disabled={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reasons: { gap: 8 },
});
