/**
 * Merchant result card (Merchant selection / list view / match confirmation).
 *
 *   [Verified • demo]                    Pin A · highlighted
 *   [SA] Sample Merchant A  ★ 4.8 · 120 sample reviews
 *   [truck 1.2 km · 5–10 min · sample estimate]
 *   Sample price per kg                              ₦1,480
 *   Delivery available · ₦1,500 sample fee
 *   [ Select Merchant → ]
 */
import { Star, Truck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ENV } from '@/config/env';
import { radii, useTheme } from '@/theme';
import type { Merchant } from '@/types/domain';
import { formatDistance, formatEta, formatNaira } from '@/utils/format';

import { AppText } from '../ui/AppText';
import { Avatar } from '../ui/Misc';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';

type Props = {
  merchant: Merchant;
  /** Highlighted = violet outline + primary CTA; otherwise secondary CTA. */
  highlighted: boolean;
  /** Right-hand pin caption, e.g. "Pin A · highlighted" / "Selected · Pin A". */
  pinCaption: string;
  onSelect?: () => void;
  /** Compact = identity + ETA only (match confirmation). */
  compact?: boolean;
};

export function MerchantCard({ merchant, highlighted, pinCaption, onSelect, compact = false }: Props) {
  const { colors } = useTheme();
  // Live plants carry real coordinates; illustrative demo cards do not.
  const isLive = !ENV.useMocks && typeof merchant.latitude === 'number' && typeof merchant.longitude === 'number';

  const identity = (
    <View style={styles.identity}>
      <Avatar initials={merchant.initials} />
      <View style={styles.profile}>
        <AppText variant="merchantIdentity" style={styles.name} numberOfLines={1}>
          {merchant.name}
        </AppText>
        <View style={styles.rating} accessible accessibilityLabel={`Rated ${merchant.rating} from ${merchant.reviewCount} ${isLive ? 'reviews' : 'sample reviews'}`}>
          <Icon icon={Star} size={12} color="illustrationCoral" />
          <AppText variant="micro" color="textSecondary">
            {`${merchant.rating} · ${merchant.reviewCount} ${isLive ? 'reviews' : 'sample reviews'}`}
          </AppText>
        </View>
      </View>
    </View>
  );

  const eta = (
    <View style={[styles.eta, { backgroundColor: highlighted ? colors.surfaceSelected : colors.surfaceApp }]}>
      <Icon icon={Truck} size={18} color={highlighted ? 'actionPrimaryText' : 'textPrimary'} />
      <AppText variant="bodySmall" weight="bold" color={highlighted ? 'actionPrimaryText' : 'textPrimary'}>
        {`${formatDistance(merchant.distanceKm)} · ${formatEta(merchant.etaMinutes)} · ${isLive ? 'estimated' : 'sample estimate'}`}
      </AppText>
    </View>
  );

  const status = (
    <View style={styles.statusRow}>
      {merchant.verified ? <Badge label={isLive ? 'Verified' : 'Verified • demo'} tone="success" /> : <View />}
      <AppText variant="caption" weight="bold" color={highlighted ? 'actionPrimaryText' : 'textSecondary'}>
        {pinCaption}
      </AppText>
    </View>
  );

  if (compact) {
    return (
      <Card tone="default" style={styles.card}>
        {identity}
        {status}
        {eta}
      </Card>
    );
  }

  return (
    <Card tone={highlighted ? 'highlight' : 'default'} style={styles.card}>
      {status}
      {identity}
      {eta}
      <View style={styles.priceRow}>
        <AppText variant="bodySmall" color="textSecondary">
          {isLive ? 'Price per kg' : 'Sample price per kg'}
        </AppText>
        <AppText variant="sectionTitle">{formatNaira(merchant.pricePerKg)}</AppText>
      </View>
      <AppText variant="caption" color="statusSuccessContent">
        {merchant.deliveryAvailable
          ? `Delivery available · ${formatNaira(merchant.deliveryFee)} ${isLive ? 'delivery fee' : 'sample fee'}`
          : 'Delivery unavailable'}
      </AppText>
      {onSelect ? (
        <Button
          label="Select Merchant"
          onPress={onSelect}
          variant={highlighted ? 'primary' : 'secondary'}
          accessibilityHint={`Choose ${merchant.name} for this refill`}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, borderRadius: radii.card },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profile: { flex: 1, gap: 3 },
  name: { fontSize: 17, lineHeight: 23 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eta: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
