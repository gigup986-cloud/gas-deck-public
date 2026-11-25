/**
 * State for the 4-step refill flow:
 *   1 Find a merchant → 2 Choose merchant → 3 Confirm match → 4 Payment.
 */
import { create } from 'zustand';

import { demoAddress } from '@/data/mockData';
import { buildQuote } from '@/utils/pricing';
import type {
  DeliveryAddress,
  DeviceLocation,
  Merchant,
  OnlineMethod,
  PaymentMethod,
  PaymentStatus,
  RefillQuote,
} from '@/types/domain';

export const RADIUS_OPTIONS = [1, 3, 5] as const;
export type RadiusKm = (typeof RADIUS_OPTIONS)[number];

type RefillState = {
  /** kg requested from the dashboard refill builder. */
  kg: number;
  address: DeliveryAddress;
  radiusKm: RadiusKm;
  merchants: Merchant[];
  /** Real device GPS fix used for discovery; null means manual-address mode. */
  deviceLocation: DeviceLocation | null;
  locationError: string | null;
  selectedMerchantId: string | null;
  paymentMethod: PaymentMethod;
  onlineMethod: OnlineMethod;
  contactPhone: string;
  paymentReference: string | null;
  paymentStatus: PaymentStatus | null;
  pendingOrderId: string | null;
  paymentAuthorizationUrl: string | null;

  setKg: (kg: number) => void;
  setAddress: (address: DeliveryAddress) => void;
  setRadius: (radius: RadiusKm) => void;
  setMerchants: (merchants: Merchant[]) => void;
  setDeviceLocation: (location: DeviceLocation | null, error?: string | null) => void;
  /** null clears the current plant selection (e.g. after a discovery refresh). */
  selectMerchant: (id: string | null) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setOnlineMethod: (method: OnlineMethod) => void;
  setContactPhone: (phone: string) => void;
  setPayment: (reference: string, status: PaymentStatus, orderId?: string | null, authorizationUrl?: string | null) => void;
  /**
   * Clears checkout fields after an order is placed. Address, quantity and
   * merchant selection are kept so screens still mounted during the
   * navigation transition don't redirect; a new refill overwrites them.
   */
  resetFlow: () => void;
  reset: () => void;
};

const initial = {
  kg: 12.5,
  address: demoAddress,
  radiusKm: 3 as RadiusKm,
  merchants: [] as Merchant[],
  deviceLocation: null as DeviceLocation | null,
  locationError: null as string | null,
  selectedMerchantId: null as string | null,
  paymentMethod: 'delivery' as PaymentMethod,
  onlineMethod: 'card' as OnlineMethod,
  contactPhone: '',
  paymentReference: null as string | null,
  paymentStatus: null as PaymentStatus | null,
  pendingOrderId: null as string | null,
  paymentAuthorizationUrl: null as string | null,
};

export const useRefillStore = create<RefillState>()((set) => ({
  ...initial,
  setKg: (kg) => set({ kg }),
  setAddress: (address) => set({ address }),
  setRadius: (radiusKm) => set({ radiusKm }),
  setMerchants: (merchants) => set({ merchants }),
  setDeviceLocation: (deviceLocation, error = null) => set({ deviceLocation, locationError: error }),
  selectMerchant: (selectedMerchantId) => set({ selectedMerchantId }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setOnlineMethod: (onlineMethod) => set({ onlineMethod }),
  setContactPhone: (contactPhone) => set({ contactPhone }),
  setPayment: (paymentReference, paymentStatus, orderId, authorizationUrl) =>
    set((s) => ({
      paymentReference,
      paymentStatus,
      pendingOrderId: orderId !== undefined ? orderId : s.pendingOrderId,
      paymentAuthorizationUrl: authorizationUrl !== undefined ? authorizationUrl : s.paymentAuthorizationUrl,
    })),
  resetFlow: () =>
    set({
      paymentReference: null,
      paymentStatus: null,
      pendingOrderId: null,
      paymentAuthorizationUrl: null,
      radiusKm: initial.radiusKm,
    }),
  reset: () => set(initial),
}));

/** Selected merchant (or undefined before step 2). */
export function useSelectedMerchant(): Merchant | undefined {
  return useRefillStore((s) => s.merchants.find((m) => m.id === s.selectedMerchantId));
}

/** Quote for the current kg using the selected merchant's prices, if any. */
export function useRefillQuote(): RefillQuote {
  const kg = useRefillStore((s) => s.kg);
  const merchant = useSelectedMerchant();
  return merchant ? buildQuote(kg, merchant.pricePerKg, merchant.deliveryFee) : buildQuote(kg);
}
