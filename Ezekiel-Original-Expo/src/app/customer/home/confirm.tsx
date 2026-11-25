/**
 * Refill step 3 — Figma "Match confirmation" (32:7173).
 */
import { Redirect, router } from 'expo-router';
import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SupportLink } from '@/components/layout/SupportLink';
import { LiveMap } from '@/components/map/LiveMap';
import { SampleMap } from '@/components/map/SampleMap';
import { AddressCard } from '@/components/refill/AddressCard';
import { GradientPanel } from '@/components/refill/GradientPanel';
import { MerchantCard } from '@/components/refill/MerchantCard';
import { NoticeBanner } from '@/components/refill/NoticeBanner';
import { AppText, Button } from '@/components/ui';
import { ENV } from '@/config/env';
import { useLiveRoute } from '@/hooks/useLiveRoute';
import { useRefillQuote, useRefillStore, useSelectedMerchant } from '@/store/refillStore';
import { useSettingsStore } from '@/store/settingsStore';
import { formatDistance, formatKg, formatNaira } from '@/utils/format';

export default function ConfirmMatchScreen() {
  const merchant = useSelectedMerchant();
  const address = useRefillStore((s) => s.address);
  const deviceLocation = useRefillStore((s) => s.deviceLocation);
  const quote = useRefillQuote();
  const offline = useSettingsStore((s) => s.simulateOffline);

  const liveCenter =
    deviceLocation ??
    (typeof address.latitude === 'number' && typeof address.longitude === 'number'
      ? { latitude: address.latitude, longitude: address.longitude }
      : null);
  const liveMatch =
    !ENV.useMocks &&
    !!liveCenter &&
    !!merchant &&
    typeof merchant.latitude === 'number' &&
    typeof merchant.longitude === 'number';
  const routeDestination =
    merchant && typeof merchant.latitude === 'number' && typeof merchant.longitude === 'number'
      ? { latitude: merchant.latitude, longitude: merchant.longitude }
      : null;
  const { route } = useLiveRoute(liveMatch ? liveCenter : null, routeDestination);
  const routeInfo = route
    ? `${route.source === 'google-routes' ? 'Road route' : 'Estimated route'} · ${formatDistance(route.distanceMeters / 1000)} · ${route.durationMinutes} min`
    : undefined;

  if (!merchant) return <Redirect href="/customer/home" />;

  const pin = merchant.mapPosition;
  const customer = { x: 235, y: 98 };

  return (
    <Screen>
      <PageHeader title="Your gas merchant" demo progress={{ step: 3, total: 4 }} />
      <View style={styles.message}>
        <AppText variant="refillTitle" accessibilityRole="header">
          Your refill, a little closer.
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {ENV.useMocks ? 'Review your sample match and delivery details.' : 'Review your match and delivery details.'}
        </AppText>
      </View>

      {liveMatch && liveCenter ? (
        <LiveMap
          height={180}
          center={liveCenter}
          route={route?.path}
          routeInfo={routeInfo}
          pins={[
            {
              id: merchant.id,
              label: `${merchant.pin} · ${formatDistance(merchant.distanceKm)}`,
              description: merchant.name,
              latitude: merchant.latitude as number,
              longitude: merchant.longitude as number,
              highlighted: true,
            },
          ]}
        />
      ) : (
        <SampleMap
          height={180}
          customer={customer}
          pins={[{ x: pin.x, y: Math.min(pin.y, 60), label: `${merchant.pin} · ${formatDistance(merchant.distanceKm)}`, highlighted: true, description: merchant.name }]}
          route={[
            { x: pin.x, y: Math.min(pin.y, 60) + 18 },
            { x: pin.x, y: 86 },
            { x: 180, y: 86 },
            { x: 180, y: 98 },
            { x: customer.x - 18, y: 98 },
          ]}
        />
      )}

      <MerchantCard merchant={merchant} highlighted pinCaption={`Selected · Pin ${merchant.pin}`} compact />

      <View style={styles.section}>
        <AppText variant="sectionTitle" accessibilityRole="header">
          Where should we deliver?
        </AppText>
        <AddressCard address={address} showNote onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })} />
        <AppText variant="micro" color="textSecondary">
          Use a landmark or nearest junction; no postcode needed. Add a contact phone when placing your order.
        </AppText>
      </View>

      <GradientPanel gap={10}>
        <AppText variant="sectionTitle">Your refill</AppText>
        <AppText variant="bodySmall">
          {`${formatKg(quote.kg)} LPG refill · Delivery ${merchant.deliveryAvailable ? 'available' : 'unavailable'}. ${ENV.useMocks ? 'Sample unit price' : 'Unit price'}: ${formatNaira(quote.pricePerKg)}/kg.`}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {`Refill ${formatNaira(quote.subtotal)} + delivery ${formatNaira(quote.deliveryFee)} + service ${formatNaira(quote.serviceFee)}.${ENV.useMocks ? ' All prices and fees are sample values.' : ''}`}
        </AppText>
        <View style={styles.total} accessible accessibilityLabel={`Total including delivery ${formatNaira(quote.total)}`}>
          <AppText variant="bodySmall" weight="extraBold">
            Total incl. delivery
          </AppText>
          <AppText variant="wordmark">{formatNaira(quote.total)}</AppText>
        </View>
      </GradientPanel>

      {offline ? (
        <NoticeBanner icon={WifiOff} title="You’re offline" body="Reconnect before confirming. Availability could not be refreshed." />
      ) : null}

      <Button
        label="Confirm & Continue"
        disabled={offline || !merchant.deliveryAvailable}
        onPress={() => router.push('/customer/home/payment')}
        accessibilityHint="Choose a payment method next"
      />
      {ENV.useMocks ? (
        <AppText variant="micro" color="textSecondary" align="center">
          Demo match only. Review a payment method next; no order or payment is placed here.
        </AppText>
      ) : null}
      <SupportLink />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { gap: 4 },
  section: { gap: 10 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
