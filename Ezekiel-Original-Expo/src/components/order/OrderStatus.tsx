/**
 * Order status presentation: badge labels/tones and the delivery timeline
 * (Placed → Accepted → On the way → Delivered).
 */
import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import type { Order, OrderStatus } from '@/types/domain';
import { formatTime } from '@/utils/dates';

import { AppText } from '../ui/AppText';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Icon } from '../ui/Icon';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Waiting for merchant',
  accepted: 'Accepted',
  on_the_way: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  declined: 'Declined',
};

const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  placed: 'peach',
  accepted: 'lavender',
  on_the_way: 'lavender',
  delivered: 'success',
  cancelled: 'neutral',
  declined: 'neutral',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'placed', label: 'Order placed' },
  { status: 'accepted', label: 'Merchant accepted' },
  { status: 'on_the_way', label: 'On the way' },
  { status: 'delivered', label: 'Delivered' },
];

export function OrderTimeline({ order }: { order: Order }) {
  const { colors } = useTheme();
  const reachedAt = (s: OrderStatus) => order.timeline.find((e) => e.status === s)?.at;
  const currentIndex = STEPS.findIndex((s) => s.status === order.status);

  return (
    <View style={styles.wrap} accessibilityRole="list" accessibilityLabel="Delivery progress">
      {STEPS.map((step, i) => {
        const at = reachedAt(step.status);
        const done = !!at;
        const current = i === currentIndex && order.status !== 'delivered';
        return (
          <View key={step.status} style={styles.row} accessible accessibilityLabel={`${step.label}${done ? `, at ${formatTime(at!)}` : ', pending'}`}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  done
                    ? { backgroundColor: colors.actionPrimary, borderColor: colors.actionPrimary }
                    : { backgroundColor: colors.surfaceCard, borderColor: colors.borderOrder },
                ]}
              >
                {done ? <Icon icon={Check} size={12} color="onActionPrimary" strokeWidth={2.6} /> : null}
              </View>
              {i < STEPS.length - 1 ? (
                <View style={[styles.line, { backgroundColor: reachedAt(STEPS[i + 1].status) ? colors.actionPrimary : colors.borderOrder }]} />
              ) : null}
            </View>
            <View style={styles.text}>
              <AppText variant="bodySmall" weight={current ? 'extraBold' : done ? 'bold' : 'regular'} color={done ? 'textPrimary' : 'textSecondary'}>
                {step.label}
              </AppText>
              {done ? (
                <AppText variant="micro" color="textSecondary">
                  {formatTime(at!)}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: { flexDirection: 'row', gap: 12, minHeight: 44 },
  rail: { alignItems: 'center', width: 22 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, marginVertical: 2 },
  text: { flex: 1, paddingTop: 1, gap: 1 },
});
