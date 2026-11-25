/**
 * Saved delivery addresses (Account › Saved addresses). The default address
 * pre-fills the dashboard and the refill flow.
 */
import { create } from 'zustand';

import { ENV, isDemoSessionToken } from '@/config/env';
import { demoSavedAddresses } from '@/data/mockData';
import { api } from '@/services/http';
import { inferNigerianLocation } from '@/services/locationService';
import type { SavedAddress } from '@/types/domain';
import { makeId } from '@/utils/dates';

import { useRefillStore } from './refillStore';
import { useSessionStore } from './sessionStore';

type AddressInput = Omit<SavedAddress, 'id' | 'isDefault' | 'isExample'> & { isDefault?: boolean };

type BackendAddress = {
  id: string;
  label: string;
  streetAddress: string;
  area: string;
  state: string;
  landmark?: string | null;
  deliveryNotes?: string | null;
  latitude: number;
  longitude: number;
  isDefault: boolean;
};

function mapBackendAddress(raw: BackendAddress): SavedAddress {
  return {
    id: raw.id,
    label: raw.label,
    line: raw.streetAddress,
    landmarkNote: raw.landmark ?? raw.deliveryNotes ?? undefined,
    area: raw.area,
    state: raw.state,
    latitude: raw.latitude,
    longitude: raw.longitude,
    isDefault: Boolean(raw.isDefault),
    isExample: false,
  };
}

function isLiveMode(): boolean {
  const token = useSessionStore.getState().token;
  return !ENV.useMocks && !isDemoSessionToken(token);
}

type AddressState = {
  addresses: SavedAddress[];
  add: (input: AddressInput) => SavedAddress;
  update: (id: string, input: AddressInput) => void;
  remove: (id: string) => void;
  setDefault: (id: string) => void;
  fetchAddresses: () => Promise<SavedAddress[]>;
  saveAddressRemote: (existingId: string | undefined, input: AddressInput) => Promise<SavedAddress>;
  removeAddressRemote: (id: string) => Promise<void>;
  reset: () => void;
};

/** Ensures exactly one default remains. */
function normalise(list: SavedAddress[], defaultId?: string): SavedAddress[] {
  if (list.length === 0) return [];
  const target = defaultId ?? list.find((a) => a.isDefault)?.id ?? list[0]?.id;
  return list.map((a) => ({ ...a, isDefault: a.id === target }));
}

function syncDefaultRefillAddress(list: SavedAddress[]) {
  const def = list.find((a) => a.isDefault) ?? list[0];
  if (def) {
    useRefillStore.getState().setAddress({
      label: def.label,
      line: def.line,
      landmarkNote: def.landmarkNote,
      area: def.area,
      state: def.state,
      latitude: def.latitude,
      longitude: def.longitude,
      isExample: def.isExample,
    });
  }
}

export const useAddressStore = create<AddressState>()((set, get) => ({
  addresses: ENV.useMocks ? demoSavedAddresses : [],

  add: (input) => {
    const address: SavedAddress = { ...input, id: makeId('addr'), isExample: false, isDefault: false };
    set((s) => ({ addresses: normalise([...s.addresses, address], input.isDefault ? address.id : undefined) }));
    return get().addresses.find((a) => a.id === address.id)!;
  },

  update: (id, input) =>
    set((s) => ({
      addresses: normalise(
        s.addresses.map((a) => (a.id === id ? { ...a, ...input, isExample: false } : a)),
        input.isDefault ? id : undefined,
      ),
    })),

  remove: (id) => set((s) => ({ addresses: normalise(s.addresses.filter((a) => a.id !== id)) })),

  setDefault: (id) => set((s) => ({ addresses: normalise(s.addresses, id) })),

  fetchAddresses: async () => {
    if (!isLiveMode()) return get().addresses;
    const raw = await api<BackendAddress[]>('/api/addresses');
    const mapped = normalise(raw.map(mapBackendAddress));
    set({ addresses: mapped });
    syncDefaultRefillAddress(mapped);
    return mapped;
  },

  saveAddressRemote: async (existingId, input) => {
    if (!isLiveMode()) {
      if (existingId) {
        get().update(existingId, input);
        return get().addresses.find((a) => a.id === existingId)!;
      }
      return get().add(input);
    }

    const geo = inferNigerianLocation(input.line, {
      latitude: input.latitude,
      longitude: input.longitude,
      area: input.area,
      state: input.state,
    });

    const payload = {
      label: input.label,
      streetAddress: input.line,
      area: geo.area,
      state: geo.state,
      landmark: input.landmarkNote,
      latitude: geo.latitude,
      longitude: geo.longitude,
      isDefault: Boolean(input.isDefault),
    };

    const savedRaw = existingId
      ? await api<BackendAddress>(`/api/addresses/${encodeURIComponent(existingId)}`, { method: 'PATCH', body: payload })
      : await api<BackendAddress>('/api/addresses', { method: 'POST', body: payload });

    const saved = mapBackendAddress(savedRaw);
    set((s) => {
      const exists = s.addresses.some((a) => a.id === saved.id);
      const next = exists
        ? s.addresses.map((a) => (a.id === saved.id ? saved : a))
        : [...s.addresses, saved];
      const normalised = normalise(next, saved.isDefault ? saved.id : undefined);
      syncDefaultRefillAddress(normalised);
      return { addresses: normalised };
    });
    return saved;
  },

  removeAddressRemote: async (id) => {
    if (!isLiveMode()) {
      get().remove(id);
      return;
    }
    await api(`/api/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' });
    set((s) => {
      const normalised = normalise(s.addresses.filter((a) => a.id !== id));
      syncDefaultRefillAddress(normalised);
      return { addresses: normalised };
    });
  },

  reset: () => set({ addresses: ENV.useMocks ? demoSavedAddresses : [] }),
}));

export function useDefaultAddress(): SavedAddress | undefined {
  return useAddressStore((s) => s.addresses.find((a) => a.isDefault));
}
