/**
 * Refill step 1 — "Find a gas merchant".
 *
 * One route, three designed states:
 *   scanning   Figma "Scanning"                  (32:6890)
 *   empty      Figma "Scanning / No results"     (32:7427)
 *   offline    Figma "Scanning / Connection lost" (32:7558)
 * A successful search moves straight on to step 2.
 */
import { router } from 'expo-router';
import { LocateFixed, MapPin, WifiOff } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SupportLink } from '@/components/layout/SupportLink';
import { LiveMap } from '@/components/map/LiveMap';
import { SampleMap } from '@/components/map/SampleMap';
import { AddressCard } from '@/components/refill/AddressCard';
import { NoticeBanner } from '@/components/refill/NoticeBanner';
import { AppText, Button, OptionButton } from '@/components/ui';
import { ENV } from '@/config/env';
import { sampleMerchants } from '@/data/mockData';
import { NetworkError } from '@/services/errors';
import { inferNigerianLocation, requestDiscoveryLocation, watchDiscoveryLocation } from '@/services/locationService';
import { searchMerchants } from '@/services/merchantService';
import { RADIUS_OPTIONS, useRefillStore } from '@/store/refillStore';
import { radii, useTheme } from '@/theme';

type ScanState = 'scanning' | 'empty' | 'offline' | 'error';

export default function ScanningScreen() {
  const { colors } = useTheme();
  const address = useRefillStore((s) => s.address);
  const radiusKm = useRefillStore((s) => s.radiusKm);
  const kg = useRefillStore((s) => s.kg);
  const deviceLocation = useRefillStore((s) => s.deviceLocation);
  const locationError = useRefillStore((s) => s.locationError);
  const setDeviceLocation = useRefillStore((s) => s.setDeviceLocation);
  const setRadius = useRefillStore((s) => s.setRadius);
  const setMerchants = useRefillStore((s) => s.setMerchants);

  const [locating, setLocating] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(false);

  const refreshLocation = async () => {
    setLocating(true);
    try {
      setDeviceLocation(await requestDiscoveryLocation());
    } catch (error) {
      setDeviceLocation(null, error instanceof Error ? error.message : 'Location is unavailable.');
    } finally {
      setLocating(false);
    }
  };

  // Permission is requested as soon as the signed-in customer opens discovery.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void refreshLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Movement updates re-run discovery automatically (50 m threshold).
  useEffect(() => {
    if (ENV.useMocks || locationError) return;
    let active = true;
    let stop: (() => void) | undefined;
    watchDiscoveryLocation((location) => {
      if (active) setDeviceLocation(location);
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
  }, [locationError, setDeviceLocation]);

  // Each search is identified by its inputs, GPS fix + a retry counter. The
  // screen stays "scanning" until the CURRENT search arrives, so a slow,
  // superseded search can never overwrite a newer one.
  const locationKey = deviceLocation
    ? `${deviceLocation.latitude.toFixed(5)}|${deviceLocation.longitude.toFixed(5)}|${deviceLocation.capturedAt}`
    : 'manual-address';
  const searchKey = `${radiusKm}|${kg}|${address.label}|${address.line}|${locationKey}|${attempt}`;
  const [outcome, setOutcome] = useState<{
    key: string;
    state: Exclude<ScanState, 'scanning'>;
    message?: string;
  } | null>(null);
  const state: ScanState = locating || outcome?.key !== searchKey ? 'scanning' : outcome.state;

  useEffect(() => {
    if (locating) return;
    let cancelled = false;
    searchMerchants({ address, radiusKm, kg, location: deviceLocation })
      .then((results) => {
        if (cancelled) return;
        if (results.length === 0) {
          setOutcome({ key: searchKey, state: 'empty' });
          return;
        }
        setMerchants(results);
        router.replace('/customer/home/merchants');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof NetworkError) {
          setOutcome({ key: searchKey, state: 'offline' });
        } else {
          // Surface the real API rejection (e.g. stale GPS or no coverage)
          // instead of mislabelling it as "no merchants".
          setOutcome({
            key: searchKey,
            state: 'error',
            message: err instanceof Error ? err.message : 'Nearby discovery failed.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
    // searchKey already encodes radius, kg, address, GPS fix and retry attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey, locating]);

  const nextRadius = RADIUS_OPTIONS.find((r) => r > radiusKm);

  // Manual fallback still uses a real, stored/inferred address coordinate and
  // is labelled as manual. Sample geography is only for mock/offline mode.
  const manualCoords =
    typeof address.latitude === 'number' && typeof address.longitude === 'number'
      ? { latitude: address.latitude, longitude: address.longitude }
      : inferNigerianLocation(address.line, { area: address.area, state: address.state });
  const mapCenter = deviceLocation ?? manualCoords;

  const title =
    state === 'scanning'
      ? 'Finding your refill'
      : state === 'empty'
        ? 'Let’s look a little further'
        : state === 'offline'
          ? 'Connection lost'
          : 'Nearby search could not complete';

  return (
    <Screen>
      <PageHeader title="Find a gas merchant" demo progress={{ step: 1, total: 4 }} />
      <AppText variant="refillTitle" accessibilityRole="header" accessibilityLiveRegion="polite">
        {title}
      </AppText>

      <AddressCard address={address} onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })} />

      <View style={styles.radius}>
        <AppText variant="fieldLabel">{state === 'offline' ? 'Saved search radius' : 'Search radius'}</AppText>
        <View style={styles.radiusRow} accessibilityRole="radiogroup" accessibilityLabel="Search radius">
          {RADIUS_OPTIONS.map((r) => (
            <OptionButton key={r} label={`${r} km`} selected={r === radiusKm} onPress={() => setRadius(r)} />
          ))}
        </View>
      </View>

      <View style={styles.locationRow}>
        <AppText variant="micro" color="textSecondary" style={styles.flex}>
          {deviceLocation
            ? `GPS fix ±${deviceLocation.accuracyMeters ? Math.round(deviceLocation.accuracyMeters) : '?'} m · ${deviceLocation.latitude.toFixed(5)}, ${deviceLocation.longitude.toFixed(5)}`
            : locationError ?? `Using saved address · ${address.line}`}
        </AppText>
        <Button
          label={deviceLocation ? 'Refresh GPS' : 'Use my location'}
          icon={LocateFixed}
          variant="secondary"
          loading={locating}
          onPress={() => void refreshLocation()}
        />
      </View>

      {locationError ? (
        <NoticeBanner
          icon={MapPin}
          title="Location unavailable"
          body={`${locationError} You can still choose a saved address or landmark below.`}
        />
      ) : null}

      <View style={styles.locationRow}>
        <Button
          label="Choose address manually"
          variant="secondary"
          onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })}
        />
      </View>

      {!ENV.useMocks && mapCenter ? (
        <LiveMap
          center={mapCenter}
          centerLabel={deviceLocation ? 'You · GPS' : 'Manual location'}
          radiusKm={radiusKm}
          height={state === 'scanning' ? 240 : 205}
          scanning={state === 'scanning'}
        />
      ) : (
        <SampleMap height={state === 'scanning' ? 240 : 205} scanning={state === 'scanning'} />
      )}

      {state === 'scanning' ? (
        <View style={[styles.scanCard, { backgroundColor: colors.surfaceSelected }]} accessibilityLiveRegion="polite">
          <View style={styles.scanTitle}>
            <View style={[styles.dot, { backgroundColor: colors.actionPrimary }]} />
            <AppText variant="cardHeading" color="actionPrimaryText" style={styles.flex}>
              {locating ? 'Getting your GPS location…' : 'Scanning nearby for verified gas merchants…'}
            </AppText>
          </View>
          <AppText variant="caption" color="textSecondary">
            {ENV.useMocks
              ? `Searching within ${radiusKm} km of your example address. Demo scan only; no live verification.`
              : deviceLocation
                ? `Checking verified plants within ${radiusKm} km of your live GPS position.`
                : `Checking verified plants within ${radiusKm} km of ${address.line} (manual location).`}
          </AppText>
        </View>
      ) : null}

      {state === 'empty' ? (
        <>
          <NoticeBanner
            icon={MapPin}
            title={ENV.useMocks ? `No sample merchants within ${radiusKm} km` : `No verified merchants within ${radiusKm} km`}
            body={`${nextRadius ? `Try ${nextRadius} km or change` : 'Change'} your landmark to search a different area.`}
          />
          {nextRadius ? <Button label={`Expand radius to ${nextRadius} km`} onPress={() => setRadius(nextRadius)} /> : null}
          <Button label="Change landmark" variant="secondary" onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })} />
        </>
      ) : null}

      {state === 'offline' ? (
        <>
          <NoticeBanner
            icon={WifiOff}
            title="Your search is saved"
            body={`${address.line} and your ${radiusKm} km radius are preserved. Live availability and verification could not be refreshed.`}
          />
          <Button label="Retry" onPress={() => setAttempt((a) => a + 1)} />
          {ENV.useMocks ? (
            <>
              <Button
                label="View sample list offline"
                variant="secondary"
                onPress={() => {
                  setMerchants(sampleMerchants.filter((m) => m.distanceKm <= radiusKm));
                  router.replace({ pathname: '/customer/home/merchants', params: { view: 'list', offline: '1' } });
                }}
              />
              <AppText variant="micro" color="textSecondary">
                Offline list is demo-only, not current merchant availability. Reconnect before confirming.
              </AppText>
            </>
          ) : (
            <Button
              label="Change landmark"
              variant="secondary"
              onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })}
            />
          )}
        </>
      ) : null}

      {state === 'error' ? (
        <>
          <NoticeBanner
            icon={MapPin}
            title="Location search failed"
            body={outcome?.message ?? 'The nearby-plants service could not complete this search.'}
          />
          <Button label="Retry" onPress={() => setAttempt((a) => a + 1)} />
          <Button
            label="Change landmark"
            variant="secondary"
            onPress={() => router.push({ pathname: '/account/addresses', params: { select: '1' } })}
          />
        </>
      ) : null}

      <SupportLink />
    </Screen>
  );
}

const styles = StyleSheet.create({
  radius: { gap: 10 },
  radiusRow: { flexDirection: 'row', gap: 9 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  scanCard: { borderRadius: radii.reassurance, padding: 14, gap: 8 },
  scanTitle: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 8 },
  flex: { flex: 1 },
});
