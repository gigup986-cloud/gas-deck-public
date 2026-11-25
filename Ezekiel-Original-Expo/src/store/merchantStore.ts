/**
 * Merchant workspace state: business profile, availability, stock, the order
 * queue and earnings. MOCK data until the backend phase.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ENV, isDemoSessionToken } from '@/config/env';
import { demoEarnings, demoIncomingOrder, demoMerchantProfile, demoStock } from '@/data/mockData';
import { ApiError, api } from '@/services/http';
import { inferNigerianLocation } from '@/services/locationService';
import type { EarningEntry, MerchantProfile, Order, OrderStatus, StockSettings } from '@/types/domain';
import { isSameDay, makeId } from '@/utils/dates';
import { normaliseNigerianPhone } from '@/utils/validation';

import { mapBackendOrderToFrontend } from './ordersStore';
import { useSessionStore } from './sessionStore';
import { secureStorage } from './storage';

function isLiveMode(): boolean {
  const token = useSessionStore.getState().token;
  return !ENV.useMocks && !isDemoSessionToken(token);
}

type MerchantState = {
  /** null until onboarding (business details) is completed. */
  profile: MerchantProfile | null;
  open: boolean;
  stock: StockSettings;
  orders: Order[];
  earnings: EarningEntry[];
  completeOnboarding: (profile: Omit<MerchantProfile, 'verification'>) => void;
  completeOnboardingRemote: (profile: Omit<MerchantProfile, 'verification'>) => Promise<MerchantProfile>;
  loadBackendMerchant: () => Promise<MerchantProfile | null>;
  refreshOrdersAndEarnings: () => Promise<void>;
  /** Loads the demo merchant (used by the "Demo access" sign-in). */
  loadDemo: () => void;
  setOpen: (open: boolean) => void;
  setOpenRemote: (open: boolean) => Promise<void>;
  saveStock: (stock: StockSettings) => void;
  saveStockRemote: (stock: StockSettings) => Promise<void>;
  accept: (id: string) => void;
  acceptRemote: (id: string) => Promise<void>;
  decline: (id: string, reason: string) => void;
  declineRemote: (id: string, reason: string) => Promise<void>;
  advance: (id: string) => void;
  dispatchRemote: (id: string) => Promise<void>;
  deliverWithPinRemote: (id: string, pin: string) => Promise<void>;
  reset: () => void;
};

/** Next status a merchant can move an accepted order to. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  accepted: 'on_the_way',
  on_the_way: 'delivered',
};

function withStatus(order: Order, status: OrderStatus, extra: Partial<Order> = {}): Order {
  return { ...order, ...extra, status, timeline: [...order.timeline, { status, at: new Date().toISOString() }] };
}

function mapVendorProfile(v: any): MerchantProfile {
  return {
    id: v.id,
    businessName: v.name,
    businessAddress: v.address,
    area: v.area,
    latitude: v.latitude ?? undefined,
    longitude: v.longitude ?? undefined,
    licenceNumber: v.nmdpraLicense ?? undefined,
    verification: v.isVerified ? 'verified' : 'pending',
  };
}

function mapVendorStock(v: any): StockSettings {
  const availableKg = typeof v.currentStockKg === 'number' ? v.currentStockKg : demoStock.availableKg;
  return {
    inStock: Boolean(v.inStock ?? availableKg > 0) && availableKg > 0,
    availableKg,
    pricePerKg: v.pricePerKg ?? demoStock.pricePerKg,
    deliveryFee: v.deliveryFee ?? demoStock.deliveryFee,
    sizes: Array.isArray(v.supportedSizes) && v.supportedSizes.length > 0 ? v.supportedSizes : demoStock.sizes,
  };
}

const initial = {
  profile: null as MerchantProfile | null,
  open: true,
  stock: demoStock,
  orders: [] as Order[],
  earnings: [] as EarningEntry[],
};

export const useMerchantStore = create<MerchantState>()(
  persist(
    (set, get) => ({
      ...initial,

      completeOnboarding: (profile) =>
        // New merchants start unverified; verification is done by Gas Deck ops.
        set({ profile: { ...profile, verification: 'pending' }, orders: [], earnings: [] }),

      completeOnboardingRemote: async (profile) => {
        if (!isLiveMode()) {
          get().completeOnboarding(profile);
          return get().profile!;
        }
        const user = useSessionStore.getState().user;
        const phoneNational = normaliseNigerianPhone(user?.phone ?? '') ?? '8000000000';
        const geo = inferNigerianLocation(profile.businessAddress, {
          latitude: profile.latitude,
          longitude: profile.longitude,
          area: profile.area,
        });
        const vendor = await api<any>('/api/vendors', {
          method: 'POST',
          body: {
            name: profile.businessName.trim(),
            address: profile.businessAddress.trim(),
            area: geo.area,
            latitude: geo.latitude,
            longitude: geo.longitude,
            pricePerKg: demoStock.pricePerKg,
            deliveryFee: demoStock.deliveryFee,
            phone: `+234${phoneNational}`,
            supportedSizes: demoStock.sizes,
            currentStockKg: demoStock.availableKg,
            inStock: true,
            isOpen: true,
            ...(profile.licenceNumber ? { nmdpraLicense: profile.licenceNumber.trim() } : {}),
          },
        });
        const mappedProfile = mapVendorProfile(vendor);
        set({
          profile: mappedProfile,
          open: Boolean(vendor.isOpen ?? true),
          stock: mapVendorStock(vendor),
          orders: [],
          earnings: [],
        });
        return mappedProfile;
      },

      loadBackendMerchant: async () => {
        if (!isLiveMode()) return get().profile;
        try {
          const vendor = await api<any>('/api/vendors/me');
          const mappedProfile = mapVendorProfile(vendor);
          set({
            profile: mappedProfile,
            open: Boolean(vendor.isOpen ?? true),
            stock: mapVendorStock(vendor),
          });
          await get().refreshOrdersAndEarnings();
          return mappedProfile;
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            set({ profile: null, orders: [], earnings: [] });
            return null;
          }
          throw err;
        }
      },

      refreshOrdersAndEarnings: async () => {
        if (!isLiveMode()) return;
        const [rawOrders, earningsRes] = await Promise.all([
          api<any[]>('/api/orders?limit=100').catch(() => []),
          api<{ entries: EarningEntry[] }>('/api/vendors/me/earnings').catch(() => ({ entries: [] })),
        ]);
        set({
          orders: (Array.isArray(rawOrders) ? rawOrders : []).map(mapBackendOrderToFrontend),
          earnings: Array.isArray(earningsRes.entries) ? earningsRes.entries : [],
        });
      },

      loadDemo: () => set({ profile: demoMerchantProfile, orders: [demoIncomingOrder], earnings: demoEarnings }),

      setOpen: (open) => set({ open }),

      setOpenRemote: async (open) => {
        set({ open });
        const profile = get().profile;
        if (!isLiveMode() || !profile?.id) return;
        await api(`/api/vendors/${encodeURIComponent(profile.id)}`, {
          method: 'PATCH',
          body: { isOpen: open },
        });
      },

      saveStock: (stock) => set({ stock: { ...stock, inStock: stock.inStock && stock.availableKg > 0 } }),

      saveStockRemote: async (stock) => {
        const cleanStock = { ...stock, inStock: stock.inStock && stock.availableKg > 0 };
        set({ stock: cleanStock });
        const profile = get().profile;
        if (!isLiveMode() || !profile?.id) return;
        const updated = await api<any>(`/api/vendors/${encodeURIComponent(profile.id)}`, {
          method: 'PATCH',
          body: {
            inStock: cleanStock.inStock,
            currentStockKg: cleanStock.availableKg,
            pricePerKg: cleanStock.pricePerKg,
            deliveryFee: cleanStock.deliveryFee,
            supportedSizes: cleanStock.sizes,
          },
        });
        set({ stock: mapVendorStock(updated) });
      },

      accept: (id) =>
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id && o.status === 'placed' ? withStatus(o, 'accepted') : o)),
          // Reserve the gas for this order.
          stock: { ...s.stock, availableKg: Math.max(0, s.stock.availableKg - (s.orders.find((o) => o.id === id)?.kg ?? 0)) },
        })),

      acceptRemote: async (id) => {
        if (!isLiveMode()) {
          get().accept(id);
          return;
        }
        const res = await api<{ order: any }>(`/api/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status: 'VENDOR_ACCEPTED' },
        });
        const mapped = mapBackendOrderToFrontend(res.order);
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? mapped : o)),
        }));
      },

      decline: (id, reason) =>
        set((s) => ({ orders: s.orders.map((o) => (o.id === id && o.status === 'placed' ? withStatus(o, 'declined', { cancelReason: reason }) : o)) })),

      declineRemote: async (id, reason) => {
        if (!isLiveMode()) {
          get().decline(id, reason);
          return;
        }
        const res = await api<{ order: any }>(`/api/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status: 'CANCELLED', reason },
        });
        const mapped = mapBackendOrderToFrontend(res.order);
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? { ...mapped, status: 'declined', cancelReason: reason } : o)),
        }));
      },

      advance: (id) => {
        const order = get().orders.find((o) => o.id === id);
        const next = order ? NEXT_STATUS[order.status] : undefined;
        if (!order || !next) return;
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? withStatus(o, next, next === 'delivered' ? { paymentStatus: 'confirmed' } : {}) : o)),
          earnings:
            next === 'delivered'
              ? [{ id: makeId('earn'), orderReference: order.reference, amount: order.total, at: new Date().toISOString() }, ...s.earnings]
              : s.earnings,
        }));
      },

      dispatchRemote: async (id) => {
        if (!isLiveMode()) {
          get().advance(id);
          return;
        }
        const res = await api<{ order: any }>(`/api/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status: 'OUT_FOR_DELIVERY' },
        });
        const mapped = mapBackendOrderToFrontend(res.order);
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? mapped : o)),
        }));
      },

      deliverWithPinRemote: async (id, pin) => {
        if (!isLiveMode()) {
          get().advance(id);
          return;
        }
        await api(`/api/orders/${encodeURIComponent(id)}/verify-pin`, {
          method: 'POST',
          body: { pin },
        });
        const res = await api<{ order: any }>(`/api/orders/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: { status: 'DELIVERED' },
        });
        const mapped = mapBackendOrderToFrontend(res.order);
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? mapped : o)),
        }));
        await get().refreshOrdersAndEarnings();
      },

      reset: () => set(initial),
    }),
    {
      // Business profile + settings survive restarts; orders/earnings come from the API later.
      name: 'gasdeck.merchant',
      storage: secureStorage,
      partialize: (s) => ({ profile: s.profile, open: s.open, stock: s.stock }),
    },
  ),
);

/** Totals for the "Today at a glance" card. */
export function summariseToday(earnings: EarningEntry[]) {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const today = earnings.filter((e) => isSameDay(e.at, now));
  const prev = earnings.filter((e) => isSameDay(e.at, yesterday));
  const sum = (list: EarningEntry[]) => list.reduce((t, e) => t + e.amount, 0);
  const todayTotal = sum(today);
  const prevTotal = sum(prev);
  const changePct = prevTotal > 0 ? Math.round(((todayTotal - prevTotal) / prevTotal) * 100) : null;
  return { todayTotal, delivered: today.length, changePct };
}
