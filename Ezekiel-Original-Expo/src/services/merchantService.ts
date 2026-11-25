/**
 * Merchant discovery — MOCK implementation.
 *
 * The function signatures are the contract the backend phase should keep;
 * only the bodies change. Latency is simulated so loading states are visible.
 */
import { ENV, isDemoSessionToken } from '@/config/env';
import { DELIVERY_ETA, sampleMerchants } from '@/data/mockData';
import { useRefillStore } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { DeliveryAddress, DeviceLocation, Merchant } from '@/types/domain';
import { initialsOf } from '@/utils/format';

import { NetworkError } from './errors';
import { api } from './http';
import { inferNigerianLocation, isTrustedDiscoveryLocation } from './locationService';

const SIMULATED_LATENCY_MS = 1400;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const merchantCache = new Map<string, Merchant>();

type BackendVendor = {
  id: string;
  name: string;
  phone?: string | null;
  area?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number;
  distanceMeters?: number;
  etaMinutes?: { minMinutes: number; maxMinutes: number } | null;
  deliveryTimeMin?: string | null;
  rating?: number;
  reviewCount?: number;
  pricePerKg: number;
  deliveryFee: number;
  isVerified?: boolean;
  isOpen?: boolean;
  inStock?: boolean;
  currentStockKg?: number;
  supportedSizes?: number[];
  withinDeliveryCoverage?: boolean;
};

function parseEtaRange(raw: string | null | undefined): readonly [number, number] {
  if (!raw) return DELIVERY_ETA;
  const nums = raw.match(/\d+/g)?.map(Number).filter(Number.isFinite) ?? [];
  if (nums.length >= 2) return [nums[0], Math.max(nums[0], nums[1])];
  if (nums.length === 1) return [nums[0], nums[0] + 10];
  return DELIVERY_ETA;
}

const PIN_SLOTS = [
  { x: 99.5, y: 72.5 },
  { x: 299, y: 56.6 },
  { x: 185, y: 42 },
  { x: 64, y: 158 },
  { x: 262, y: 162 },
];

function mapBackendVendor(v: BackendVendor, index: number): Merchant {
  const pos = PIN_SLOTS[index % PIN_SLOTS.length];
  return {
    id: v.id,
    pin: String.fromCharCode(65 + (index % 26)),
    name: v.name,
    initials: initialsOf(v.name),
    rating: Number((v.rating ?? 0).toFixed(1)),
    reviewCount: v.reviewCount ?? 0,
    distanceKm: typeof v.distanceMeters === 'number'
      ? v.distanceMeters / 1000
      : Number((v.distanceKm ?? 1.0).toFixed(1)),
    distanceMeters: v.distanceMeters,
    etaMinutes: v.etaMinutes
      ? ([v.etaMinutes.minMinutes, v.etaMinutes.maxMinutes] as const)
      : parseEtaRange(v.deliveryTimeMin),
    latitude: typeof v.latitude === 'number' ? v.latitude : undefined,
    longitude: typeof v.longitude === 'number' ? v.longitude : undefined,
    pricePerKg: v.pricePerKg,
    deliveryFee: v.deliveryFee,
    verified: v.isVerified ?? true,
    deliveryAvailable: v.withinDeliveryCoverage ?? v.isOpen ?? true,
    phone: v.phone ?? undefined,
    area: v.area ?? undefined,
    supportedSizes: v.supportedSizes,
    inStock: v.inStock,
    availableKg: v.currentStockKg,
    mapPosition: pos,
  };
}

export type MerchantSearch = {
  address: DeliveryAddress;
  radiusKm: number;
  kg?: number;
  /** Real device fix. When present the backend receives GPS metadata, not a landmark guess. */
  location?: DeviceLocation | null;
};

/** Returns verified merchants within the radius, nearest first. */
export async function searchMerchants({ address, radiusKm, kg, location }: MerchantSearch): Promise<Merchant[]> {
  if (useSettingsStore.getState().simulateOffline) throw new NetworkError();

  const token = useSessionStore.getState().token;
  if (!ENV.useMocks && !isDemoSessionToken(token)) {
    const requestedKg = kg ?? useRefillStore.getState().kg;
    const roundedHalfKg = Math.max(0.5, Math.round(requestedKg * 2) / 2);

    // One validation rule for acquisition, storage and the request. A fix that
    // is imprecise or stale is sent as source=manual, never mislabelled as GPS.
    const trustedGps = location && isTrustedDiscoveryLocation(location) ? location : null;
    const coords = trustedGps
      ? { latitude: trustedGps.latitude, longitude: trustedGps.longitude }
      : inferNigerianLocation(address.line, {
          latitude: address.latitude,
          longitude: address.longitude,
          area: address.area,
          state: address.state,
        });

    const qs = new URLSearchParams({
      latitude: String(coords.latitude),
      longitude: String(coords.longitude),
      radiusKm: String(radiusKm),
      source: trustedGps ? 'gps' : 'manual',
      supportedSizeKg: String(roundedHalfKg),
      verifiedOnly: 'true',
      openOnly: 'true',
    });
    if (trustedGps) {
      qs.set('accuracyMeters', String(trustedGps.accuracyMeters));
      qs.set('capturedAt', trustedGps.capturedAt);
    }

    const data = await api<{ vendors: BackendVendor[] }>(`/api/geo/nearby-plants?${qs.toString()}`);
    const mapped = (data.vendors ?? []).map((v, i) => {
      const m = mapBackendVendor(v, i);
      merchantCache.set(m.id, m);
      return m;
    });
    return mapped.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  await wait(SIMULATED_LATENCY_MS);
  return sampleMerchants
    .filter((m) => m.distanceKm <= radiusKm)
    .slice()
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function fetchMerchantById(id: string): Promise<Merchant | undefined> {
  const cached = getMerchantById(id);
  if (cached) return cached;
  if (ENV.useMocks || isDemoSessionToken(useSessionStore.getState().token)) return undefined;
  try {
    const raw = await api<BackendVendor>(`/api/vendors/${encodeURIComponent(id)}`);
    const mapped = mapBackendVendor(raw, 0);
    merchantCache.set(mapped.id, mapped);
    return mapped;
  } catch {
    return undefined;
  }
}

export function getMerchantById(id: string | null | undefined): Merchant | undefined {
  if (!id) return undefined;
  return (
    merchantCache.get(id) ??
    useRefillStore.getState().merchants.find((m) => m.id === id) ??
    sampleMerchants.find((m) => m.id === id)
  );
}
