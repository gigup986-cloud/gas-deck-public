/**
 * Customer orders: placing, live status, cancelling, rating.
 *
 * MOCK: `placeOrder` simulates the merchant moving the order through
 * accepted → on the way → delivered on timers. In the backend phase these
 * transitions arrive from the server (polling or push) instead.
 */
import { create } from 'zustand';

import { ENV, isDemoSessionToken } from '@/config/env';
import { DEMO_MERCHANT_PHONE, DELIVERY_ETA, demoPastOrders } from '@/data/mockData';
import { api } from '@/services/http';
import type {
  DeliveryAddress,
  Merchant,
  OnlineMethod,
  Order,
  OrderRating,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefillQuote,
  UserProfile,
} from '@/types/domain';
import { makeId } from '@/utils/dates';
import { formatKg, initialsOf } from '@/utils/format';

import { mapBackendOrderToFrontend, mapBackendStatusToFrontend } from '@/utils/orderMapper';

import { useNotificationsStore } from './notificationsStore';
import { useSessionStore } from './sessionStore';
import { useSettingsStore } from './settingsStore';

export { mapBackendOrderToFrontend, mapBackendStatusToFrontend };

/** Demo timings (ms after placing) for each automatic status change. */
const SIMULATION: { status: OrderStatus; afterMs: number }[] = [
  { status: 'accepted', afterMs: 5_000 },
  { status: 'on_the_way', afterMs: 15_000 },
  { status: 'delivered', afterMs: 35_000 },
];

/** Customer may cancel before merchant acceptance (matches backend state machine). */
export const CANCELLABLE: OrderStatus[] = ['placed'];
export const ACTIVE: OrderStatus[] = ['placed', 'accepted', 'on_the_way'];

function isLiveMode(): boolean {
  const token = useSessionStore.getState().token;
  return !ENV.useMocks && !isDemoSessionToken(token);
}

export type PlaceOrderInput = {
  reference: string;
  user: UserProfile;
  merchant: Merchant;
  quote: RefillQuote;
  address: DeliveryAddress;
  contactPhone: string;
  paymentMethod: PaymentMethod;
  onlineMethod?: OnlineMethod;
  paymentStatus: PaymentStatus;
};

export type CreateBackendOrderInput = {
  vendorId: string;
  kg: number;
  deliveryAddressId: string;
  deliveryInstructions?: string;
  paymentMethod: PaymentMethod;
  onlineMethod?: OnlineMethod;
};

type OrdersState = {
  orders: Order[];
  placeOrder: (input: PlaceOrderInput) => Order;
  upsertOrder: (order: Order) => void;
  fetchOrders: () => Promise<Order[]>;
  fetchOrder: (id: string) => Promise<Order | undefined>;
  createBackendOrder: (input: CreateBackendOrderInput) => Promise<Order>;
  setStatus: (id: string, status: OrderStatus) => void;
  cancel: (id: string, reason: string) => void;
  cancelOrderRemote: (id: string, reason: string) => Promise<void>;
  rate: (id: string, rating: OrderRating) => void;
  rateOrderRemote: (id: string, rating: OrderRating) => Promise<void>;
  reset: () => void;
};

const timers = new Map<string, ReturnType<typeof setTimeout>[]>();

function clearTimers(id: string) {
  timers.get(id)?.forEach(clearTimeout);
  timers.delete(id);
}

const STATUS_COPY: Partial<Record<OrderStatus, (o: Order) => { title: string; body: string }>> = {
  accepted: (o) => ({ title: 'Order accepted', body: `${o.merchantName} accepted your ${formatKg(o.kg)} refill.` }),
  on_the_way: (o) => ({ title: 'On the way', body: `Your refill is on the way — about ${o.etaMinutes[0]}–${o.etaMinutes[1]} minutes.` }),
  delivered: (o) => ({ title: 'Delivered', body: `Your ${formatKg(o.kg)} refill was delivered. Tap to rate ${o.merchantName}.` }),
  cancelled: (o) => ({ title: 'Order cancelled', body: `Order ${o.reference} was cancelled.` }),
};

export const useOrdersStore = create<OrdersState>()((set, get) => ({
  orders: ENV.useMocks ? demoPastOrders : [],

  upsertOrder: (order) =>
    set((s) => {
      const exists = s.orders.some((o) => o.id === order.id);
      return {
        orders: exists ? s.orders.map((o) => (o.id === order.id ? order : o)) : [order, ...s.orders],
      };
    }),

  fetchOrders: async () => {
    if (!isLiveMode()) return get().orders;
    const raw = await api<any[]>('/api/orders?limit=50');
    const mapped = (Array.isArray(raw) ? raw : []).map(mapBackendOrderToFrontend);
    set({ orders: mapped });
    return mapped;
  },

  fetchOrder: async (id) => {
    if (!isLiveMode()) return get().orders.find((o) => o.id === id);
    const raw = await api<any>(`/api/orders/${encodeURIComponent(id)}`);
    const mapped = mapBackendOrderToFrontend(raw);
    get().upsertOrder(mapped);
    return mapped;
  },

  createBackendOrder: async (input) => {
    const backendMethod =
      input.paymentMethod === 'delivery'
        ? 'PAY_ON_DELIVERY'
        : input.onlineMethod === 'bank_transfer'
          ? 'ONLINE_TRANSFER'
          : input.onlineMethod === 'ussd'
            ? 'ONLINE_USSD'
            : input.onlineMethod === 'mobile_money'
              ? 'ONLINE_MOBILE_MONEY'
              : 'ONLINE_CARD';

    const res = await api<{ order: any }>('/api/orders', {
      method: 'POST',
      body: {
        vendorId: input.vendorId,
        orderType: 'BY_WEIGHT',
        cylinderSizeKg: Math.max(0.5, Math.round(input.kg * 2) / 2),
        deliveryAddressId: input.deliveryAddressId,
        ...(input.deliveryInstructions ? { deliveryInstructions: input.deliveryInstructions } : {}),
        paymentMethod: backendMethod,
        ...(input.paymentMethod === 'online' && input.onlineMethod ? { onlineChannel: input.onlineMethod } : {}),
      },
    });
    const mapped = mapBackendOrderToFrontend(res.order);
    get().upsertOrder(mapped);
    return mapped;
  },

  placeOrder: (input) => {
    const now = new Date().toISOString();
    const order: Order = {
      id: makeId('ord'),
      reference: input.reference,
      customerName: input.user.fullName,
      customerInitials: initialsOf(input.user.fullName),
      customerPhone: input.contactPhone,
      address: input.address.line,
      landmarkNote: input.address.landmarkNote,
      kg: input.quote.kg,
      pricePerKg: input.quote.pricePerKg,
      subtotal: input.quote.subtotal,
      deliveryFee: input.quote.deliveryFee,
      serviceFee: input.quote.serviceFee,
      total: input.quote.total,
      merchantId: input.merchant.id,
      merchantName: input.merchant.name,
      merchantPhone: input.merchant.phone ?? DEMO_MERCHANT_PHONE,
      paymentMethod: input.paymentMethod,
      onlineMethod: input.onlineMethod,
      paymentStatus: input.paymentStatus,
      status: 'placed',
      createdAt: now,
      etaMinutes: input.merchant.etaMinutes ?? DELIVERY_ETA,
      timeline: [{ status: 'placed', at: now }],
    };
    set((s) => ({ orders: [order, ...s.orders] }));

    timers.set(
      order.id,
      SIMULATION.map(({ status, afterMs }) => setTimeout(() => get().setStatus(order.id, status), afterMs)),
    );
    return order;
  },

  setStatus: (id, status) => {
    const current = get().orders.find((o) => o.id === id);
    if (!current || current.status === status || current.status === 'cancelled') return;
    const at = new Date().toISOString();
    const updated: Order = {
      ...current,
      status,
      timeline: [...current.timeline, { status, at }],
      // Pay-on-delivery is settled when the refill arrives.
      paymentStatus: status === 'delivered' && current.paymentMethod === 'delivery' ? 'confirmed' : current.paymentStatus,
    };
    set((s) => ({ orders: s.orders.map((o) => (o.id === id ? updated : o)) }));
    if (status === 'delivered') clearTimers(id);

    const copy = STATUS_COPY[status]?.(updated);
    if (copy && useSettingsStore.getState().orderUpdates) {
      useNotificationsStore.getState().push({ ...copy, href: `/customer/orders/${id}` });
    }
  },

  cancel: (id, reason) => {
    const current = get().orders.find((o) => o.id === id);
    if (!current || !CANCELLABLE.includes(current.status)) return;
    clearTimers(id);
    set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, cancelReason: reason } : o)) }));
    get().setStatus(id, 'cancelled');
  },

  cancelOrderRemote: async (id, reason) => {
    if (!isLiveMode()) {
      get().cancel(id, reason);
      return;
    }
    const res = await api<{ order: any }>(`/api/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status: 'CANCELLED', reason },
    });
    const mapped = mapBackendOrderToFrontend(res.order);
    get().upsertOrder({ ...mapped, status: 'cancelled', cancelReason: reason });
  },

  rate: (id, rating) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, rating } : o)) })),

  rateOrderRemote: async (id, rating) => {
    if (!isLiveMode()) {
      get().rate(id, rating);
      return;
    }
    await api(`/api/orders/${encodeURIComponent(id)}/rating`, {
      method: 'POST',
      body: { stars: rating.stars, ...(rating.comment ? { comment: rating.comment } : {}) },
    });
    get().rate(id, rating);
  },

  reset: () => {
    timers.forEach((list) => list.forEach(clearTimeout));
    timers.clear();
    set({ orders: ENV.useMocks ? demoPastOrders : [] });
  },
}));

export function useOrder(id: string | undefined): Order | undefined {
  return useOrdersStore((s) => s.orders.find((o) => o.id === id));
}
