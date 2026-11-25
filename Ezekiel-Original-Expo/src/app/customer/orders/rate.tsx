/**
 * Rate the merchant after delivery (1–5 stars + optional comment).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, TextField } from '@/components/ui';
import { NetworkError } from '@/services/errors';
import { ApiError } from '@/services/http';
import { useOrder, useOrdersStore } from '@/store/ordersStore';
import { useTheme } from '@/theme';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export default function RateOrderScreen() {
  const { colors } = useTheme();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const order = useOrder(orderId);
  const rateOrderRemote = useOrdersStore((s) => s.rateOrderRemote);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!order || order.status !== 'delivered') return <Redirect href="/customer/orders" />;

  const onSubmit = async () => {
    if (!stars || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await rateOrderRemote(order.id, { stars, comment: comment.trim() || undefined });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof NetworkError ? e.message : 'Could not save your rating right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Rate your refill" />
      <AppText variant="refillTitle" accessibilityRole="header">
        {`How was ${order.merchantName}?`}
      </AppText>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => setStars(n)}
            accessibilityRole="radio"
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
            aria-checked={stars === n}
            hitSlop={6}
          >
            <Star
              size={40}
              strokeWidth={1.8}
              color={n <= stars ? colors.illustrationCoral : colors.textSecondary}
              fill={n <= stars ? colors.illustrationCoral : 'transparent'}
            />
          </Pressable>
        ))}
      </View>
      <AppText variant="bodySmall" weight="bold" align="center" color="textSecondary">
        {stars ? LABELS[stars] : 'Tap a star'}
      </AppText>
      <TextField
        label="Anything to add? (optional)"
        value={comment}
        onChangeText={setComment}
        placeholder="Fast delivery, sealed cylinder…"
        maxLength={300}
        multiline
      />
      {error ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <Button
        label="Submit rating"
        icon={null}
        loading={submitting}
        disabled={!stars}
        onPress={onSubmit}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 8 },
});
