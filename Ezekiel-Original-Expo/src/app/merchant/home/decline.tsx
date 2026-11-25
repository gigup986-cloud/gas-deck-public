/**
 * Decline an incoming order — asks for a reason and confirms, so a stray tap
 * on "Decline" can't drop a customer's order.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { MethodRow } from '@/components/refill/PaymentOption';
import { AppText, Button, TextField } from '@/components/ui';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { useMerchantStore } from '@/store/merchantStore';
import { formatKg, formatNaira } from '@/utils/format';

const REASONS = ['Out of stock', 'Too far to deliver', 'No rider available', 'Closing soon', 'Other'] as const;

export default function DeclineOrderScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const order = useMerchantStore((s) => s.orders.find((o) => o.id === orderId));
  const declineRemote = useMerchantStore((s) => s.declineRemote);
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const [other, setOther] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!order || order.status !== 'placed') return <Redirect href="/merchant/home" />;

  const onConfirm = async () => {
    if (!reason) return setError('Choose a reason.');
    if (reason === 'Other' && other.trim().length < 3) return setError('Tell the customer briefly why.');
    setError(null);
    setSubmitting(true);
    try {
      await declineRemote(order.id, reason === 'Other' ? other.trim() : reason);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not decline this order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top']}>
      <PageHeader title="Decline order" />
      <AppText variant="refillTitle" accessibilityRole="header">
        {`Decline #${order.reference}?`}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        {`${formatKg(order.kg)} for ${order.customerName} · ${formatNaira(order.total)}. The customer will be told and can choose another merchant.`}
      </AppText>
      <View style={styles.reasons} accessibilityRole="radiogroup" accessibilityLabel="Reason for declining">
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
      <Button label="Decline order" icon={null} onPress={onConfirm} loading={submitting} />
      <Button label="Go back" variant="secondary" icon={null} onPress={() => router.back()} disabled={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reasons: { gap: 8 },
});
