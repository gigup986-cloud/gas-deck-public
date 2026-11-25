/**
 * Domain types shared by screens, stores and (later) the API layer.
 * Keep these framework-free so the backend phase can reuse them.
 */

export type UserRole = 'customer' | 'merchant';

export type UserProfile = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  role: UserRole;
};

export type DeliveryAddress = {
  /** Short tag shown in the eyebrow, e.g. "Home". */
  label: string;
  /** Street or landmark line, e.g. "24 Blueroof, Alakahia". */
  line: string;
  /** Free-text directions — Gas Deck uses landmarks, not postcodes. */
  landmarkNote?: string;
  /** Optional area / state / coordinates used for live backend discovery and orders. */
  area?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  /** True while the app is showing placeholder (demo) address data. */
  isExample: boolean;
};

export type MerchantPin = string;

/** Real device coordinates + the metadata the backend needs to trust them. */
export type DeviceLocation = {
  latitude: number;
  longitude: number;
  /** Radius of uncertainty in metres. Null when the device does not report it. */
  accuracyMeters: number | null;
  /** ISO timestamp from the device's position fix. */
  capturedAt: string;
};

export type Merchant = {
  id: string;
  pin: MerchantPin;
  name: string;
  initials: string;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  etaMinutes: readonly [number, number];
  pricePerKg: number;
  deliveryFee: number;
  verified: boolean;
  deliveryAvailable: boolean;
  phone?: string;
  area?: string;
  supportedSizes?: number[];
  inStock?: boolean;
  availableKg?: number;
  /** Position on the illustrative map (0–354 × 0–230 reference space). Used only by demo data. */
  mapPosition: { x: number; y: number };
  /** Real registered plant coordinates (live discovery only). */
  latitude?: number;
  longitude?: number;
  /** Metre precision from the backend; used for nearby labels. */
  distanceMeters?: number;
};

export type RefillQuote = {
  kg: number;
  pricePerKg: number;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
};

export type PaymentMethod = 'delivery' | 'online';
export type OnlineMethod = 'card' | 'bank_transfer' | 'ussd' | 'mobile_money';

/**
 * Payment outcome as reported by the payment service.
 * `unknown` drives the "Payment status unknown" screen — the user must NOT be
 * offered a second payment while in this state.
 */
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'unknown';

/**
 * Order lifecycle. `placed` is a new request waiting for the merchant;
 * `cancelled` is by the customer, `declined` by the merchant.
 */
export type OrderStatus = 'placed' | 'accepted' | 'on_the_way' | 'delivered' | 'cancelled' | 'declined';

export type OrderEvent = { status: OrderStatus; at: string };

export type OrderRating = { stars: number; comment?: string };

export type Order = {
  id: string;
  reference: string;
  customerName: string;
  customerInitials: string;
  customerPhone: string;
  address: string;
  landmarkNote?: string;
  kg: number;
  pricePerKg: number;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
  merchantId: string;
  merchantName: string;
  merchantPhone: string;
  paymentMethod: PaymentMethod;
  onlineMethod?: OnlineMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  /** ISO timestamp. */
  createdAt: string;
  etaMinutes: readonly [number, number];
  timeline: OrderEvent[];
  rating?: OrderRating;
  cancelReason?: string;
  /** Customer-only 6-digit confirmation PIN returned by the backend while active. */
  completionPin?: string;
  deliveryAddressId?: string;
};

/** Saved address with an id so it can be edited / chosen as default. */
export type SavedAddress = DeliveryAddress & { id: string; isDefault: boolean };

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  /** ISO timestamp. */
  at: string;
  read: boolean;
  /** Deep link target, e.g. "/customer/orders/abc". */
  href?: string;
};

export type MerchantProfile = {
  id?: string;
  businessName: string;
  businessAddress: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  /** NMDPRA LPG licence / CAC registration, if provided. */
  licenceNumber?: string;
  verification: 'pending' | 'verified';
};

export type StockSettings = {
  inStock: boolean;
  availableKg: number;
  pricePerKg: number;
  deliveryFee: number;
  /** Cylinder sizes the merchant refills, in kg. */
  sizes: number[];
};

export type EarningEntry = {
  id: string;
  orderReference: string;
  amount: number;
  /** ISO timestamp. */
  at: string;
};
