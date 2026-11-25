/**
 * Merchant › Earnings — today / 7-day totals, a simple daily bar chart and
 * recent payments. Not in the Figma file; uses the summary-card recipe.
 */
import { Landmark } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Card, IconTile } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { useMerchantStore } from '@/store/merchantStore';
import { useSessionStore } from '@/store/sessionStore';
import { radii, spacing, useTheme } from '@/theme';
import { formatRelative, isSameDay } from '@/utils/dates';
import { formatNaira } from '@/utils/format';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function EarningsScreen() {
  const { colors } = useTheme();
  const earnings = useMerchantStore((s) => s.earnings);
  const refreshOrdersAndEarnings = useMerchantStore((s) => s.refreshOrdersAndEarnings);
  const token = useSessionStore((s) => s.token);
  const live = !ENV.useMocks && !isDemoSessionToken(token);

  useEffect(() => {
    if (!live) return;
    void refreshOrdersAndEarnings().catch(() => undefined);
  }, [live, refreshOrdersAndEarnings]);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const items = earnings.filter((e) => isSameDay(e.at, d));
    return { label: i === 6 ? 'Today' : DAY[d.getDay()], total: items.reduce((t, e) => t + e.amount, 0), count: items.length };
  });
  const weekTotal = days.reduce((t, d) => t + d.total, 0);
  const weekCount = days.reduce((t, d) => t + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.total));

  return (
    <Screen>
      <AppText variant="refillTitle" accessibilityRole="header" style={styles.title}>
        Earnings
      </AppText>

      <View style={[styles.summary, { backgroundColor: colors.surfaceMerchantSummary }]}>
        <AppText variant="bodySmall" weight="bold" style={{ color: colors.onMerchantSummary }}>
          Last 7 days
        </AppText>
        <AppText variant="merchantMetric" style={{ color: colors.onMerchantSummary }}>
          {formatNaira(weekTotal)}
        </AppText>
        <AppText variant="micro" style={{ color: colors.summarySecondary }}>
          {`${weekCount} deliveries · avg ${formatNaira(weekCount ? Math.round(weekTotal / weekCount) : 0)} per order`}
        </AppText>
        <View style={styles.chart} accessibilityRole="image" accessibilityLabel={days.map((d) => `${d.label} ${formatNaira(d.total)}`).join(', ')}>
          {days.map((d) => (
            <View key={d.label} style={styles.barCol}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: `${Math.max(4, (d.total / max) * 100)}%`, backgroundColor: d.label === 'Today' ? colors.illustrationPeach : colors.summaryDate }]} />
              </View>
              <AppText variant="micro" style={{ color: colors.summarySecondary }}>
                {d.label}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <Card tone="selected" radius={radii.reassurance} style={styles.row}>
        <IconTile icon={Landmark} tone="card" />
        <View style={styles.flex}>
          <AppText variant="bodySmall" weight="extraBold">
            Payouts
          </AppText>
          <AppText variant="micro" color="textSecondary">
            {live
              ? 'Delivered online orders and confirmed pay-on-delivery orders appear below.'
              : 'Online payments are paid out to your bank account. Bank details and payout history arrive with the backend phase.'}
          </AppText>
        </View>
      </Card>

      <AppText variant="sectionTitle">Recent payments</AppText>
      {earnings.length ? (
        earnings.slice(0, 15).map((e) => (
          <View key={e.id} style={[styles.payment, { borderBottomColor: colors.borderDefault }]}>
            <View style={styles.flex}>
              <AppText variant="bodySmall" weight="bold">{`#${e.orderReference}`}</AppText>
              <AppText variant="micro" color="textSecondary">
                {formatRelative(e.at)}
              </AppText>
            </View>
            <AppText variant="bodySmall" weight="extraBold" color="statusSuccessContent">
              {`+${formatNaira(e.amount)}`}
            </AppText>
          </View>
        ))
      ) : (
        <AppText variant="caption" color="textSecondary">
          Completed deliveries will show here.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  summary: { borderRadius: radii.card, padding: spacing.merchantSummaryPadding, gap: 6 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 110, marginTop: 12 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  payment: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
