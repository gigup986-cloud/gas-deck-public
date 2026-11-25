/**
 * Refill step 2 — "Choose your gas merchant".
 *   Map view   Figma "Merchant selection"             (32:7015)
 *   List view  Figma "Merchant selection / List view" (32:7690)
 */
import { router, useLocalSearchParams } from 'expo-router';
import { List, LocateFixed, Map as MapIcon, MapPin as MapPinIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SupportLink } from '@/components/layout/SupportLink';
import { LiveMap, type LiveMapPin } from '@/components/map/LiveMap';
import { SampleMap, type MapPin } from '@/components/map/SampleMap';
import { AddressCard } from '@/components/refill/AddressCard';
import { MerchantCard } from '@/components/refill/MerchantCard';
import { AppText, Button, OptionButton } from '@/components/ui';
import { ENV } from '@/config/env';
import { useLiveRoute } from '@/hooks/useLiveRoute';
import {
  isTrustedDiscoveryLocation,
  requestDiscoveryLocation,
  watchDiscoveryLocation,
} from '@/services/locationService';
import { searchMerchants } from '@/services/merchantService';
import { useRefillStore } from '@/store/refillStore';
import { useTheme } from '@/theme';
import type { Merchant } from '@/types/domain';
import { formatDistance } from '@/utils/format';

/** Caption and map centre distinguish validated GPS from manual addresses. */
type View_ = 'map' | 'list';

export default function MerchantsScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ view?: string; offline?: string }>();
  const [view, setView] = useState<View_>(params.view === 'list' ? 'list' : 'map');
  const offline = params.offline === '1';

  const address = useRefillStore((s) => s.address);
  const radiusKm = useRefillStore((s) => s.radiusKm);
  const kg = useRefillStore((s) => s.kg);
  const merchants = useRefillStore((s) => s.merchants);
  const deviceLocation = useRefillStore((s) => s.deviceLocation);
  const locationError = useRefillStore((s) => s.locationError);
  const setDeviceLocation = useRefillStore((s) => s.setDeviceLocation);
  const setMerchants = useRefillStore((s) => s.setMerchants);
  const selectMerchant = useRefillStore((s) => s.selectMerchant);
  const selectedMerchant = useRefillStore((s) => s.merchants.find((m) => m.id === s.selectedMerchantId));
  const [refreshing, setRefreshing] = useState(false);

  // The nearest plant is shown by default (list is pre-sorted). Selecting a
  // map pin writes the same store value used by the card and order confirmation
  // so all three stay in sync.
  const highlighted = selectedMerchant ?? merchants[0];

  const choose = (m: Merchant) => {
    selectMerchant(m.id);
    router.push('/customer/home/confirm');
  };

  // Re-read the device GPS and re-run discovery without leaving this screen.
  const refreshDiscovery = async () => {
    setRefreshing(true);
    try {
      const location = await requestDiscoveryLocation();
      setDeviceLocation(location);
      const results = await searchMerchants({ address, radiusKm, kg, location });
      setMerchants(results);
      // A new discovery run invalidates any previously selected plant.
      selectMerchant(null);
    } catch (error) {
      setDeviceLocation(null, error instanceof Error ? error.message : 'Location refresh failed.');
      selectMerchant(null);
    } finally {
      setRefreshing(false);
    }
  };

  // Keep discovery current while the customer is viewing the map. The watcher
  // already enforces a 50 m movement threshold; this throttle also bounds how
  // often a noisy GPS stream can trigger a request.
  useEffect(() => {
    if (ENV.useMocks || offline) return;
    let active = true;
    let stop: (() => void) | undefined;
    let lastDiscoveryAt = 0;

    watchDiscoveryLocation((location) => {
      if (!active) return;
      const now = Date.now();
      if (now - lastDiscoveryAt < 15_000) return;
      lastDiscoveryAt = now;
      const current = useRefillStore.getState();
      current.setDeviceLocation(location);
      void searchMerchants({ address: current.address, radiusKm: current.radiusKm, kg: current.kg, location })
        .then((results) => {
          if (!active) return;
          const next = useRefillStore.getState();
          next.setMerchants(results);
          if (next.selectedMerchantId && !results.some((m) => m.id === next.selectedMerchantId)) {
            next.selectMerchant(null);
          }
        })
        .catch(() => {
          // Keep the last valid discovery result; the refresh button retries.
        });
    })
      .then((unsubscribe) => {
        if (active) stop = unsubscribe;
        else unsubscribe();
      })
      .catch(() => undefined);

    return () => {
      active = false;
      stop?.();
    };
  }, [offline]);

  const usingGps = isTrustedDiscoveryLocation(deviceLocation);
  const liveCenter =
    (usingGps && deviceLocation) ??
    (typeof address.latitude === 'number' && typeof address.longitude === 'number'
      ? { latitude: address.latitude, longitude: address.longitude, accuracyMeters: null, capturedAt: '' }
      : null);
  const livePins: LiveMapPin[] = merchants
    .filter((m) => typeof m.latitude === 'number' && typeof m.longitude === 'number')
    .map((m) => ({
      id: m.id,
      label: `${m.pin} · ${formatDistance(m.distanceKm)}`,
      description: `${m.name}, ${formatDistance(m.distanceKm)} away`,
      latitude: m.latitude as number,
      longitude: m.longitude as number,
      highlighted: m.id === highlighted?.id,
    }));
  // In live mode the map always uses real centre coordinates, even when no
  // merchant is eligible. Sample geography is reserved for mock/offline mode.
  const useLiveMap = !ENV.useMocks && !offline && !!liveCenter;
  const routeDestination =
    highlighted && typeof highlighted.latitude === 'number' && typeof highlighted.longitude === 'number'
      ? { latitude: highlighted.latitude, longitude: highlighted.longitude }
      : null;
  const { route } = useLiveRoute(useLiveMap ? liveCenter : null, routeDestination);
  const routeInfo = route
    ? `${route.source === 'google-routes' ? 'Road route' : 'Estimated route'} · ${formatDistance(route.distanceMeters / 1000)} · ${route.durationMinutes} min`
    : undefined;

  const pins: MapPin[] = merchants.map((m) => ({
    x: m.mapPosition.x,
    y: m.mapPosition.y,
    label: `${m.pin} · ${formatDistance(m.distanceKm)}`,
    highlighted: m.id === highlighted?.id,
    description: `${m.name}, ${formatDistance(m.distanceKm)} away`,
  }));

  const pinCaption = (m: Merchant) =>
    m.id === highlighted?.id ? `Pin ${m.pin} · highlighted` : `Pin ${m.pin} · not selected`;

  return (
    <Screen>
      <PageHeader title="Nearby merchants" demo progress={{ step: 2, total: 4 }} />

      <View style={styles.message}>
        <AppText variant="refillTitle" accessibilityRole="header">
          Choose your gas merchant
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {offline
            ? 'Offline sample list — reconnect before confirming.'
            : ENV.useMocks
              ? 'Compare sample merchants around your landmark.'
              : usingGps
                ? 'Real gas plants from your live GPS discovery. Tap a pin to focus it.'
                : 'Verified gas plants around your selected address. Tap a pin to focus it.'}
        </AppText>
      </View>

      <View style={styles.stationHeader} accessibilityRole="header">
        <AppText variant="micro" color="textSecondary">
          SELECTED GAS STATION
        </AppText>
        {selectedMerchant ? (
          <>
            <AppText variant="sectionTitle" numberOfLines={2}>
              {selectedMerchant.name}
            </AppText>
            {selectedMerchant.area ? (
              <AppText variant="caption" color="textSecondary" numberOfLines={2}>
                {selectedMerchant.area}
                {typeof selectedMerchant.distanceKm === 'number'
                  ? ` · ${formatDistance(selectedMerchant.distanceKm)} away`
                  : ''}
              </AppText>
            ) : null}
          </>
        ) : (
          <AppText variant="sectionTitle" color="textSecondary" numberOfLines={2}>
            Choose a nearby gas station
          </AppText>
        )}
      </View>

      <AddressCard address={address} onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })} />

      <View style={styles.controls}>
        <View style={styles.toggle} accessibilityRole="tablist">
          <OptionButton role="tab" label="Map" icon={MapIcon} selected={view === 'map'} onPress={() => setView('map')} />
          <OptionButton role="tab" label="List" icon={List} selected={view === 'list'} onPress={() => setView('list')} />
        </View>
        <View style={styles.sortRow}>
          <AppText variant="caption" weight="bold" color="actionPrimaryText">
            Sort: Nearest first
          </AppText>
          <AppText variant="micro" color="textSecondary">
            {`${merchants.length} ${ENV.useMocks ? 'sample ' : ''}result${merchants.length === 1 ? '' : 's'} · ${radiusKm} km`}
          </AppText>
        </View>
        <View style={styles.locationRow}>
          <AppText variant="micro" color="textSecondary" style={styles.flex}>
            {usingGps && deviceLocation
              ? `Live GPS ±${Math.round(deviceLocation.accuracyMeters ?? 0)} m`
              : locationError
                ? `Manual location · ${address.line} (${locationError})`
                : `Manual location · ${address.line}`}
          </AppText>
          <Button
            label="Refresh location"
            icon={LocateFixed}
            variant="secondary"
            loading={refreshing}
            onPress={() => void refreshDiscovery()}
          />
        </View>
        <View style={styles.locationRow}>
          <Button
            label="Search by address instead"
            icon={MapPinIcon}
            variant="secondary"
            onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })}
          />
        </View>
      </View>

      {view === 'map' ? (
        <>
          {useLiveMap && liveCenter ? (
            <LiveMap
              center={liveCenter}
              pins={livePins}
              radiusKm={radiusKm}
              route={route?.path}
              routeInfo={routeInfo}
              onPinPress={(id) => selectMerchant(id)}
            />
          ) : (
            <SampleMap pins={pins} />
          )}
          <View style={styles.sheet}>
            <View style={[styles.grabber, { backgroundColor: colors.borderOrder }]} />
            <AppText variant="sectionTitle" accessibilityRole="header">
              {usingGps ? 'Nearest to your GPS location' : 'Nearest to your selected address'}
            </AppText>
            {merchants.length === 0 ? (
              <AppText variant="caption" color="textSecondary">
                No verified gas plant matches this location, {radiusKm} km radius and your selected refill size. Change
                the address or radius to search again.
              </AppText>
            ) : null}
            {highlighted ? (
              <MerchantCard merchant={highlighted} highlighted pinCaption={pinCaption(highlighted)} onSelect={() => choose(highlighted)} />
            ) : null}
            {merchants.length > 1 ? (
              <Pressable onPress={() => setView('list')} accessibilityRole="button" hitSlop={8}>
                <AppText variant="caption" weight="bold" color="actionPrimaryText" align="center">
                  {merchants.length === 2
                    ? `View both ${ENV.useMocks ? 'sample ' : ''}merchants in List`
                    : `View all ${ENV.useMocks ? 'sample ' : ''}merchants in List`}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : (
        <View style={styles.list}>
          {merchants.map((m) => (
            <MerchantCard key={m.id} merchant={m} highlighted={m.id === highlighted?.id} pinCaption={pinCaption(m)} onSelect={() => choose(m)} />
          ))}
        </View>
      )}

      {ENV.useMocks ? (
        <AppText variant="micro" color="textSecondary">
          Names, ratings, prices, fees and verification are illustrative placeholders, not live merchant data.
        </AppText>
      ) : null}
      <SupportLink />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { gap: 4 },
  stationHeader: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  controls: { gap: 10 },
  toggle: { flexDirection: 'row', gap: 8 },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  flex: { flex: 1 },
  sheet: { gap: 12 },
  grabber: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center' },
  list: { gap: 12 },
});
