/**
 * "Order summary" gradient card used on the payment screens.
 */
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import type { DeliveryAddress, Merchant, RefillQuote } from '@/types/domain';
import { formatKg, formatNaira } from '@/utils/format';

import { AppText } from '../ui/AppText';
import { Divider, PriceRow } from '../ui/Misc';
import { GradientPanel } from './GradientPanel';

type Props = {
  merchant: Merchant | undefined;
  quote: RefillQuote;
  address: DeliveryAddress;
};

export function OrderSummaryCard({ merchant, quote, address }: Props) {
  const { colors } = useTheme();
  return (
    <GradientPanel gap={10}>
      <AppText variant="sectionTitle" accessibilityRole="header">
        Order summary
      </AppText>
      {merchant ? (
        <AppText variant="bodySmall" weight="extraBold">
          {`${merchant.name} · ${merchant.verified ? 'Verified • demo' : 'Unverified'}`}
        </AppText>
      ) : null}
      <AppText variant="micro" color="textSecondary">
        Sample prices & fees · NGN
      </AppText>
      <View style={styles.rows}>
        <PriceRow label="LPG refill" value={formatKg(quote.kg)} />
        <PriceRow label="Unit price" value={`${formatNaira(quote.pricePerKg)}/kg`} />
        <PriceRow label="Subtotal" value={formatNaira(quote.subtotal)} />
        <PriceRow label="Delivery" value={formatNaira(quote.deliveryFee)} />
        <PriceRow label="Service fee" value={formatNaira(quote.serviceFee)} />
      </View>
      <Divider color={colors.borderPrice} />
      <View style={styles.total} accessible accessibilityLabel={`Total including delivery ${formatNaira(quote.total)}`}>
        <AppText variant="body" weight="extraBold">
          Total incl. delivery
        </AppText>
        <AppText variant="wordmark">{formatNaira(quote.total)}</AppText>
      </View>
      <AppText variant="micro" color="textSecondary">
        {`Example address: ${address.line}. ${address.landmarkNote ?? ''}`.trim()}
      </AppText>
    </GradientPanel>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 9 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
