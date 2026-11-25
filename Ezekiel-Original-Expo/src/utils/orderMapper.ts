import type { OnlineMethod, Order, OrderEvent, OrderStatus, PaymentStatus } from '../types/domain.ts';
import { initialsOf } from './format.ts';

const DEFAULT_ETA: readonly [number, number] = [5, 10];

function parseEtaRange(raw?: string | null): readonly [number, number] {
  if (!raw) return DEFAULT_ETA;
  const nums = raw.match(/\d+/g)?.map(Number).filter(Number.isFinite) ?? [];
  if (nums.length >= 2) return [nums[0], Math.max(nums[0], nums[1])];
  if (nums.length === 1) return [nums[0], nums[0] + 10];
  return DEFAULT_ETA;
}

export function mapBackendStatusToFrontend(status: string, cancelReason?: string | null): OrderStatus {
  switch (status) {
    case 'PENDING_PAYMENT':
    case 'PAYMENT_CONFIRMED':
      return 'placed';
    case 'VENDOR_ACCEPTED':
    case 'RIDER_ASSIGNED':
      return 'accepted';
    case 'OUT_FOR_DELIVERY':
      return 'on_the_way';
    case 'DELIVERED':
    case 'REFUNDED':
      return 'delivered';
    case 'CANCELLED':
      return cancelReason && /merchant|vendor|out of stock|too far|closing|rider/i.test(cancelReason)
        ? 'declined'
        : 'cancelled';
    default:
      return 'placed';
  }
}

export function mapBackendOrderToFrontend(raw: any): Order {
  const subtotal = Math.round((raw.gasAmountKobo ?? 0) / 100);
  const deliveryFee = Math.round((raw.deliveryFeeKobo ?? 0) / 100);
  const serviceFee = Math.round((raw.serviceFeeKobo ?? 0) / 100);
  const total = Math.round((raw.totalKobo ?? 0) / 100);
  const kg = Number(raw.cylinderSizeKg ?? 0);
  const pricePerKg = kg > 0 ? Math.round(subtotal / kg) : raw.vendor?.pricePerKg ?? 0;

  const isDeliveryPay = raw.paymentMethod === 'PAY_ON_DELIVERY';
  const onlineMethod: OnlineMethod | undefined = isDeliveryPay
    ? undefined
    : ((raw.onlineChannel as OnlineMethod | undefined) ??
      (raw.paymentMethod === 'ONLINE_TRANSFER'
        ? 'bank_transfer'
        : raw.paymentMethod === 'ONLINE_USSD'
          ? 'ussd'
          : raw.paymentMethod === 'ONLINE_MOBILE_MONEY'
            ? 'mobile_money'
            : 'card'));

  const psRaw = String(raw.paymentStatus ?? '').toUpperCase();
  const paymentStatus: PaymentStatus =
    psRaw === 'SUCCESSFUL' ? 'confirmed' : psRaw === 'FAILED' ? 'failed' : 'pending';

  const status = mapBackendStatusToFrontend(raw.status, raw.cancelReason);

  const historyRaw: any[] = Array.isArray(raw.statusHistory) ? raw.statusHistory : [];
  const timeline: OrderEvent[] = [];
  for (const h of historyRaw) {
    const mappedStatus = mapBackendStatusToFrontend(h.toStatus, raw.cancelReason);
    if (!timeline.some((e) => e.status === mappedStatus)) {
      timeline.push({ status: mappedStatus, at: h.createdAt ?? raw.createdAt ?? new Date().toISOString() });
    }
  }
  if (timeline.length === 0) {
    timeline.push({ status, at: raw.createdAt ?? new Date().toISOString() });
  }

  const customerName = raw.customer?.fullName ?? 'Customer';
  const addressLine = raw.deliveryAddress
    ? [raw.deliveryAddress.streetAddress, raw.deliveryAddress.area].filter(Boolean).join(', ')
    : 'Delivery address';

  return {
    id: raw.id,
    reference: raw.orderCode ?? raw.id,
    customerName,
    customerInitials: initialsOf(customerName),
    customerPhone: raw.customer?.phoneNumber ?? '',
    address: addressLine,
    landmarkNote: raw.deliveryInstructions ?? raw.deliveryAddress?.landmark ?? undefined,
    kg,
    pricePerKg,
    subtotal,
    deliveryFee,
    serviceFee,
    total,
    merchantId: raw.vendorId ?? raw.vendor?.id ?? '',
    merchantName: raw.vendor?.name ?? 'Gas Deck Merchant',
    merchantPhone: raw.vendor?.phone ?? '',
    paymentMethod: isDeliveryPay ? 'delivery' : 'online',
    onlineMethod,
    paymentStatus,
    status,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    etaMinutes: parseEtaRange(raw.vendor?.deliveryTimeMin),
    timeline,
    rating: raw.rating ? { stars: raw.rating.stars, comment: raw.rating.comment ?? undefined } : undefined,
    cancelReason: raw.cancelReason ?? undefined,
    completionPin: typeof raw.completionPin === 'string' ? raw.completionPin : undefined,
    deliveryAddressId: raw.deliveryAddressId,
  };
}
