/**
 * Placeholder data copied from / consistent with the Figma screens.
 *
 * Everything here is illustrative and labelled as such in the UI
 * ("Demo • placeholder data"). Stores seed themselves from this file; the
 * backend phase replaces it with API data. Components never import it.
 */
import type {
  DeliveryAddress,
  EarningEntry,
  Merchant,
  MerchantProfile,
  Order,
  SavedAddress,
  StockSettings,
  UserProfile,
} from '@/types/domain';

/** Standard delivery promise shown across the app. */
export const DELIVERY_ETA: readonly [number, number] = [5, 10];

export const demoCustomer: UserProfile = {
  id: 'cus_demo_001',
  fullName: 'Ezekiel Inyama',
  phone: '8012345678',
  email: 'ezekiel@example.com',
  role: 'customer',
};

export const demoAddress: DeliveryAddress = {
  label: 'Home',
  line: '24 Blueroof, Alakahia',
  landmarkNote: 'Blue gate, opposite the community market. Nearest junction: Market junction (demo).',
  isExample: true,
};

export const demoSavedAddresses: SavedAddress[] = [
  { ...demoAddress, id: 'addr_home', isDefault: true },
  {
    id: 'addr_work',
    label: 'Work',
    line: '12 Choba Road, Choba',
    landmarkNote: 'Beside the pharmacy, second floor.',
    isExample: true,
    isDefault: false,
  },
];

/** Sample merchants used by the refill flow (Pin A / Pin B on the map). */
export const sampleMerchants: readonly Merchant[] = [
  {
    id: 'sample_a',
    pin: 'A',
    name: 'Sample Merchant A',
    initials: 'SA',
    rating: 4.8,
    reviewCount: 120,
    distanceKm: 1.2,
    etaMinutes: DELIVERY_ETA,
    pricePerKg: 1480,
    deliveryFee: 1500,
    verified: true,
    deliveryAvailable: true,
    mapPosition: { x: 99.5, y: 72.5 },
  },
  {
    id: 'sample_b',
    pin: 'B',
    name: 'Sample Merchant B',
    initials: 'SB',
    rating: 4.6,
    reviewCount: 84,
    distanceKm: 2.4,
    etaMinutes: [10, 15],
    pricePerKg: 1500,
    deliveryFee: 1800,
    verified: true,
    deliveryAvailable: true,
    mapPosition: { x: 299, y: 56.6 },
  },
];

/** Placeholder merchant phone used for "Call merchant" until real data exists. */
export const DEMO_MERCHANT_PHONE = '+2348000000001';

const daysAgo = (d: number, h = 10) => {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(h, 0, 0, 0);
  return t.toISOString();
};

/** Customer's previous, delivered refill ("Your last refill"). */
export const demoPastOrders: Order[] = [
  {
    id: 'ord_prev_001',
    reference: 'GD-PL281',
    customerName: 'Ezekiel Inyama',
    customerInitials: 'EI',
    customerPhone: '8012345678',
    address: '24 Blueroof, Alakahia',
    kg: 12.5,
    pricePerKg: 1480,
    subtotal: 18500,
    deliveryFee: 1500,
    serviceFee: 0,
    total: 20000,
    merchantId: 'primegas_lekki',
    merchantName: 'PrimeGas Lekki',
    merchantPhone: DEMO_MERCHANT_PHONE,
    paymentMethod: 'delivery',
    paymentStatus: 'confirmed',
    status: 'delivered',
    createdAt: '2026-09-28T10:00:00.000Z',
    etaMinutes: DELIVERY_ETA,
    timeline: [
      { status: 'placed', at: '2026-09-28T10:00:00.000Z' },
      { status: 'accepted', at: '2026-09-28T10:01:00.000Z' },
      { status: 'on_the_way', at: '2026-09-28T10:03:00.000Z' },
      { status: 'delivered', at: '2026-09-28T10:09:00.000Z' },
    ],
    rating: { stars: 5 },
  },
];

// ---------------------------------------------------------------- merchant

export const demoMerchantProfile: MerchantProfile = {
  businessName: 'Son And Father Oil & Gas',
  businessAddress: '7 Market Road, Alakahia',
  licenceNumber: 'NMDPRA-LPG-0000 (demo)',
  verification: 'verified',
};

export const demoStock: StockSettings = {
  inStock: true,
  availableKg: 180,
  pricePerKg: 1480,
  deliveryFee: 1500,
  sizes: [3, 6, 12.5],
};

/** New request waiting on the merchant dashboard (#EM-2048 in Figma). */
export const demoIncomingOrder: Order = {
  ...demoPastOrders[0],
  id: 'ord_em_2048',
  reference: 'EM-2048',
  merchantId: 'mer_demo_001',
  merchantName: 'Son And Father Oil & Gas',
  paymentStatus: 'pending',
  status: 'placed',
  createdAt: new Date(Date.now() - 60_000).toISOString(),
  timeline: [{ status: 'placed', at: new Date(Date.now() - 60_000).toISOString() }],
  rating: undefined,
};

/** Today's 8 deliveries total ₦148,000 (matches the Figma summary card). */
export const demoEarnings: EarningEntry[] = [
  ...[20000, 20000, 18500, 18500, 20000, 15500, 18000, 17500].map((amount, i) => ({
    id: `earn_today_${i}`,
    orderReference: `EM-20${30 + i}`,
    amount,
    at: new Date(Date.now() - (i + 1) * 45 * 60_000).toISOString(),
  })),
  // Yesterday totals ₦125,500 so today reads "+18% vs yesterday", as in Figma.
  ...[20000, 20000, 18500, 18500, 20000, 15500, 13000].map((amount, i) => ({
    id: `earn_y_${i}`,
    orderReference: `EM-19${70 + i}`,
    amount,
    at: daysAgo(1, 8 + i),
  })),
  ...[6, 7, 5, 6, 3].flatMap((count, d) =>
    Array.from({ length: count }, (_, i) => ({
      id: `earn_${d}_${i}`,
      orderReference: `EM-1${d}${i}0`,
      amount: 18500 + ((i * 1500) % 4500),
      at: daysAgo(d + 2, 9 + i),
    })),
  ),
];
