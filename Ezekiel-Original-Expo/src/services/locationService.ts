/**
 * "Use my current location" → a readable street line.
 * Reverse geocoding works on iOS/Android only; on web we return coordinates
 * so the user can still confirm the spot and add a landmark.
 */
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import type { DeviceLocation } from '@/types/domain';
import { inferNigerianLocation } from '@/utils/geo';

export { inferNigerianLocation };

export class LocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocationError';
  }
}

/** Shared limits. The backend accepts up to 100 m and 300 s; we stay stricter. */
const MAX_GPS_ACCURACY_METERS = 100;
const MAX_GPS_AGE_MS = 120_000;
const FUTURE_GPS_SKEW_MS = 60_000;
const GPS_TIMEOUT_MS = 12_000;

function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new LocationError('We couldn’t get your GPS location in time. Try again or use an address.')),
      timeoutMs,
    );
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** The single source of truth for whether a fix may be sent as `source=gps`. */
export function isTrustedDiscoveryLocation(location: DeviceLocation | null | undefined, now = Date.now()): boolean {
  if (!location) return false;
  if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) return false;
  if (
    typeof location.accuracyMeters !== 'number' ||
    !Number.isFinite(location.accuracyMeters) ||
    location.accuracyMeters <= 0 ||
    location.accuracyMeters > MAX_GPS_ACCURACY_METERS
  ) {
    return false;
  }
  const captured = Date.parse(location.capturedAt);
  if (!Number.isFinite(captured)) return false;
  const age = now - captured;
  return age >= -FUTURE_GPS_SKEW_MS && age <= MAX_GPS_AGE_MS;
}

export type CurrentAddress = {
  line: string;
  area: string;
  state: string;
  latitude: number;
  longitude: number;
};

export async function getCurrentAddress(): Promise<CurrentAddress> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new LocationError('Location permission was denied. You can type your address instead.');
  }

  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch {
    throw new LocationError('We couldn’t get your location. Check that location services are on.');
  }
  const { latitude, longitude } = position.coords;

  if (Platform.OS !== 'web') {
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (place) {
        const street = [place.streetNumber, place.street ?? place.name].filter(Boolean).join(' ');
        const area = place.district ?? place.subregion ?? place.city ?? 'Current location';
        const state = place.region ?? 'Rivers State';
        const line = [street, area].filter(Boolean).join(', ');
        if (line) return { line, area, state, latitude, longitude };
      }
    } catch {
      /* fall through to coordinates */
    }
  }
  const inferred = inferNigerianLocation('', { latitude, longitude });
  return {
    line: `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
    area: inferred.area,
    state: inferred.state,
    latitude,
    longitude,
  };
}

function toDeviceLocation(position: Location.LocationObject): DeviceLocation {
  const { latitude, longitude, accuracy } = position.coords;
  return {
    latitude,
    longitude,
    accuracyMeters: typeof accuracy === 'number' && Number.isFinite(accuracy) ? accuracy : null,
    capturedAt: new Date(position.timestamp).toISOString(),
  };
}

function validateDeviceLocation(location: DeviceLocation): DeviceLocation {
  if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
    throw new LocationError('The GPS reading was invalid. Try again or search by address.');
  }
  if (location.accuracyMeters === null || !Number.isFinite(location.accuracyMeters)) {
    throw new LocationError('Your device did not report GPS accuracy. Try again or use an address.');
  }
  if (location.accuracyMeters > MAX_GPS_ACCURACY_METERS) {
    throw new LocationError('GPS accuracy is too low for nearby discovery. Try again or use an address.');
  }
  const captured = Date.parse(location.capturedAt);
  if (!Number.isFinite(captured)) {
    throw new LocationError('The GPS timestamp was invalid. Try again or use an address.');
  }
  const age = Date.now() - captured;
  if (age > MAX_GPS_AGE_MS) {
    throw new LocationError('Your GPS reading is stale. Refresh your location or use an address.');
  }
  if (age < -FUTURE_GPS_SKEW_MS) {
    throw new LocationError('Your device clock is ahead. Correct it or use an address.');
  }
  return location;
}

function validatedDiscoveryLocation(position: Location.LocationObject): DeviceLocation {
  return validateDeviceLocation(toDeviceLocation(position));
}

/**
 * Web browsers expose geolocation through navigator.geolocation, not through
 * the native Location provider. Request permission explicitly (the browser
 * prompt), then read one fresh high-accuracy fix. No coordinates are invented.
 */
async function requestWebDiscoveryLocation(): Promise<DeviceLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new LocationError('This browser does not support location. Use an address instead.');
  }
  try {
    const permission = await navigator.permissions?.query({ name: 'geolocation' });
    if (permission?.state === 'denied') {
      throw new LocationError('Location is blocked for this site. Allow it in your browser settings, then try again.');
    }
  } catch (error) {
    if (error instanceof LocationError) throw error;
    // Permission API unavailable: getCurrentPosition will prompt or fail itself.
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: GPS_TIMEOUT_MS,
      maximumAge: 0,
    });
  }).catch((error: GeolocationPositionError) => {
    if (error?.code === 1) {
      throw new LocationError('Location permission was denied. You can search by address instead.');
    }
    if (error?.code === 3) {
      throw new LocationError('We couldn’t get your GPS location in time. Try again or use an address.');
    }
    throw new LocationError('Location services are unavailable. Check your device and try again, or use an address.');
  });

  return validateDeviceLocation({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: typeof position.coords.accuracy === 'number' && Number.isFinite(position.coords.accuracy)
      ? position.coords.accuracy
      : null,
    capturedAt: new Date(position.timestamp).toISOString(),
  });
}

/**
 * Requests foreground permission (the sign-in prompt) and reads one real GPS
 * fix. Accuracy and timestamp are validated here — not just forwarded — so the
 * UI never claims a GPS-based result that the backend will reject.
 */
export async function requestDiscoveryLocation(): Promise<DeviceLocation> {
  if (Platform.OS === 'web') {
    return requestWebDiscoveryLocation();
  }
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new LocationError('Location permission was denied. You can search by address instead.');
  }

  let servicesEnabled = true;
  try {
    servicesEnabled = await Location.hasServicesEnabledAsync();
  } catch {
    // Some web contexts cannot report provider status; the fix call decides.
  }
  if (!servicesEnabled) {
    throw new LocationError('Location services are turned off. Enable them or use an address.');
  }

  let position: Location.LocationObject;
  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      GPS_TIMEOUT_MS,
    );
  } catch (error) {
    if (error instanceof LocationError) throw error;
    throw new LocationError('We couldn’t get your GPS location. Check that location services are on and try again.');
  }

  return validatedDiscoveryLocation(position);
}

/**
 * Subscribes to foreground movement updates. Returns an unsubscribe function.
 * A distance threshold plus a time floor avoids continuous tracking and tiny
 * GPS jitter; invalid updates are ignored so they cannot replace a good fix.
 */
export async function watchDiscoveryLocation(onMove: (location: DeviceLocation) => void): Promise<() => void> {
  const { status } = await Location.getForegroundPermissionsAsync();
  if (status !== 'granted') return () => undefined;

  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 50, timeInterval: 15_000 },
    (position) => {
      try {
        onMove(validatedDiscoveryLocation(position));
      } catch {
        // Ignore imprecise/stale movement updates; the last good fix remains.
      }
    },
  );
  return () => subscription.remove();
}
