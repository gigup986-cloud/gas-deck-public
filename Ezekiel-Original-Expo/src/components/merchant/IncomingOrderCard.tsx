/**
 * Merchant order card. "New" state follows the Figma incoming order (04.3):
 * 354 × 274 reference, radius 24, padding 17, gap 13, 1.5 px #E3D6F2
 * outline, white surface, no shadow. Later states swap the actions:
 * accepted → "Mark as on the way", on the way → "Mark as delivered".
 */
import { Check, Clock, KeyRound, PackageCheck, Phone, Truck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { borders, fontFamily, radii, spacing, useTheme } from '@/theme';
import type { Order } from '@/types/domain';
import { formatRelative } from '@/utils/dates';
import { formatEta, formatKg, formatNaira } from '@/utils/format';
import { formatNationalPhone } from '@/utils/validation';

import { OrderStatusBadge } from '../order/OrderStatus';

import { AppText } from '../ui/AppText';
import { Avatar, Divider } from '../ui/Misc';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';

type Props = {
  order: Order;
  onAccept?: () => void;
  onDecline?: () => void;
  onAdvance?: () => void;
  onDeliverWithPin?: (pin: string) => Promise<void> | void;
  onCall?: () => void;
  busy?: boolean;
};

export function IncomingOrderCard({ order, onAccept, onDecline, onAdvance, onDeliverWithPin, onCall, busy = false }: Props) {
  const { colors } = useTheme();
  const isNew = order.status === 'placed';
  const inProgress = order.status === 'accepted' || order.status === 'on_the_way';
  const [enteringPin, setEnteringPin] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handlePrimaryProgress = () => {
    if (order.status === 'on_the_way' && onDeliverWithPin) {
      setPinError(null);
      setEnteringPin(true);
      return;
    }
    onAdvance?.();
  };

  const handleConfirmPin = async () => {
    if (!/^\d{6}$/.test(pin)) {
      setPinError('Enter the 6-digit completion PIN from the customer.');
      return;
    }
    if (!onDeliverWithPin) return;
    setPinError(null);
    try {
      await onDeliverWithPin(pin);
      setEnteringPin(false);
      setPin('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Invalid completion PIN. Please check with the customer.');
    }
  };

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surfaceCard, borderColor: colors.borderOrder }]}
      accessibilityLabel={`${isNew ? 'New order' : 'Order'} ${order.reference} from ${order.customerName}`}
    >
      <View style={styles.between}>
        <AppText variant="bodySmall" weight="extraBold">
          {`#${order.reference}`}
        </AppText>
        {isNew ? <Badge label={`New · ${formatRelative(order.createdAt)}`} tone="peach" /> : <OrderStatusBadge status={order.status} />}
      </View>

      <View style={styles.customer}>
        <Avatar initials={order.customerInitials} round />
        <View style={styles.flex}>
          <AppText variant="cardHeading">{order.customerName}</AppText>
          <AppText variant="micro" color="textSecondary">
            {order.landmarkNote ? `${order.address} · ${order.landmarkNote}` : order.address}
          </AppText>
          {inProgress ? (
            <AppText variant="micro" color="textSecondary">
              {`+234 ${formatNationalPhone(order.customerPhone)} · ${order.paymentMethod === 'delivery' ? 'Collect payment on delivery' : 'Paid online'}`}
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={styles.between}>
        <View style={styles.flex}>
          <AppText variant="body" weight="extraBold">
            {`${formatKg(order.kg)} LPG refill`}
          </AppText>
          <AppText variant="micro" color="textSecondary">
            {`${formatNaira(order.subtotal)} + ${formatNaira(order.deliveryFee)} delivery`}
          </AppText>
        </View>
        <AppText variant="orderTotal">{formatNaira(order.total)}</AppText>
      </View>

      <Divider />

      <View style={styles.eta}>
        <Icon icon={Clock} size={16} color="actionPrimaryText" />
        <AppText variant="caption" color="textSecondary">
          {`Deliver within ${formatEta(order.etaMinutes).replace(' min', ' minutes')}`}
        </AppText>
      </View>

      {isNew && onAccept && onDecline ? (
        <View style={styles.actions}>
          <Button label="Decline" variant="ghost" icon={null} onPress={onDecline} style={styles.decline} accessibilityHint="Decline this order" />
          <Button label="Accept order" icon={Check} onPress={onAccept} loading={busy} style={styles.flex} />
        </View>
      ) : null}

      {inProgress && enteringPin && order.status === 'on_the_way' ? (
        <View style={styles.pinBox}>
          <View style={styles.eta}>
            <Icon icon={KeyRound} size={16} color="actionPrimaryText" />
            <AppText variant="caption" weight="bold">
              Ask customer for 6-digit completion PIN
            </AppText>
          </View>
          <TextInput
            value={pin}
            onChangeText={(text) => {
              setPin(text.replace(/\D/g, '').slice(0, 6));
              setPinError(null);
            }}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="••••••"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="6-digit customer completion PIN"
            style={[
              styles.pinInput,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surfaceApp,
                borderColor: pinError ? colors.illustrationCoral : colors.borderDefault,
              },
            ]}
          />
          {pinError ? (
            <AppText variant="micro" color="illustrationCoral" accessibilityRole="alert">
              {pinError}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button
              label="Cancel"
              variant="ghost"
              icon={null}
              onPress={() => {
                setEnteringPin(false);
                setPin('');
                setPinError(null);
              }}
              disabled={busy}
              style={styles.decline}
            />
            <Button
              label="Confirm delivery"
              icon={PackageCheck}
              onPress={handleConfirmPin}
              loading={busy}
              disabled={pin.length !== 6}
              style={styles.flex}
            />
          </View>
        </View>
      ) : null}

      {inProgress && !enteringPin && (onAdvance || onDeliverWithPin) ? (
        <View style={styles.actions}>
          {onCall ? <Button label="Call" variant="secondary" icon={Phone} onPress={onCall} style={styles.decline} accessibilityHint="Call the customer" /> : null}
          <Button
            label={order.status === 'accepted' ? 'Mark as on the way' : 'Mark as delivered'}
            icon={order.status === 'accepted' ? Truck : PackageCheck}
            onPress={handlePrimaryProgress}
            loading={busy}
            style={styles.flex}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.card, borderWidth: borders.selected, padding: spacing.orderCardPadding, gap: spacing.fieldGroupGap },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  customer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  eta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  decline: { paddingHorizontal: 14 },
  pinBox: { gap: 10, paddingTop: 4 },
  pinInput: {
    height: 48,
    borderWidth: 1.5,
    borderRadius: radii.control,
    textAlign: 'center',
    fontFamily: fontFamily.extraBold,
    fontSize: 20,
    letterSpacing: 8,
  },
});
