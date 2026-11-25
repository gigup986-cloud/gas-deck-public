/**
 * Payment preferences. Gas Deck never stores card numbers — saved cards will
 * be tokens held by the payment provider (Paystack/Flutterwave) and listed
 * here once the backend returns them.
 */
import { CreditCard, ShieldCheck, Truck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { MethodRow } from '@/components/refill/PaymentOption';
import { AppText, Card, IconTile } from '@/components/ui';
import { useSettingsStore } from '@/store/settingsStore';

export default function PaymentMethodsScreen() {
  const preferred = useSettingsStore((s) => s.preferredPayment);
  const setPreferred = useSettingsStore((s) => s.setPreferredPayment);

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Payment methods" />
      <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="Default payment option">
        <AppText variant="sectionTitle">Default at checkout</AppText>
        <MethodRow label="Pay on delivery" icon={Truck} selected={preferred === 'delivery'} onSelect={() => setPreferred('delivery')} />
        <MethodRow label="Pay online" icon={CreditCard} selected={preferred === 'online'} onSelect={() => setPreferred('online')} />
      </View>

      <View style={styles.section}>
        <AppText variant="sectionTitle">Saved cards</AppText>
        <Card tone="selected" radius={18} style={styles.row}>
          <IconTile icon={ShieldCheck} tone="card" />
          <AppText variant="caption" color="textSecondary" style={styles.flex}>
            Cards you save during online checkout appear here. They’re stored securely by our payment provider — Gas Deck never sees or keeps your full card number.
          </AppText>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  flex: { flex: 1 },
});
