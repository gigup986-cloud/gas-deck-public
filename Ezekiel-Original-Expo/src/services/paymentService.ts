/**
 * Payments — MOCK implementation. No money moves and no card data is handled.
 *
 * Contract notes for the backend phase:
 *  - The client never sends card numbers to our API. Online payments will be
 *    handed off to the provider's SDK / hosted checkout.
 *  - `createPayment` must be idempotent per order reference, so a retry after a
 *    timeout cannot double-charge.
 *  - When the outcome is unknown the UI only offers `checkPaymentStatus`,
 *    never a second `createPayment`.
 */
import { ENV, isDemoSessionToken } from '@/config/env';
import { useSessionStore } from '@/store/sessionStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { OnlineMethod, PaymentMethod, PaymentStatus } from '@/types/domain';

import { ApiError, api } from './http';
import { PaymentStatusUnknownError } from './errors';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type CreatePaymentInput = {
  orderReference: string;
  method: PaymentMethod;
  onlineMethod?: OnlineMethod;
  contactPhone: string;
};

export type PaymentResult = {
  reference: string;
  status: PaymentStatus;
  orderId?: string;
  order?: any;
};

export type PaystackInitResult = {
  authorizationUrl: string;
  reference: string;
  accessCode: string;
  orderId: string;
};

/** Generates a demo order/payment reference such as DEMO-GD-2048. */
export function createDemoReference(): string {
  return `DEMO-GD-${String(1000 + Math.floor(Math.random() * 9000))}`;
}

export async function initializeBackendPayment(orderId: string): Promise<PaystackInitResult> {
  return api<PaystackInitResult>('/api/payments/initialize', {
    method: 'POST',
    body: { reference: orderId },
    idempotencyKey: `pay_${orderId}`,
  });
}

export async function createPayment(input: CreatePaymentInput): Promise<PaymentResult> {
  await wait(1200);
  if (input.method === 'online' && useSettingsStore.getState().simulatePaymentTimeout) {
    throw new PaymentStatusUnknownError(input.orderReference);
  }
  // Pay on delivery creates a pending order; online "succeeds" in the demo.
  return {
    reference: input.orderReference,
    status: input.method === 'delivery' ? 'pending' : 'confirmed',
  };
}

export async function checkPaymentStatus(reference: string): Promise<PaymentResult> {
  const token = useSessionStore.getState().token;
  if (!ENV.useMocks && !isDemoSessionToken(token)) {
    try {
      const res = await api<{ order: any; paymentStatus: string; orderStatus: string }>('/api/payments/verify', {
        method: 'POST',
        body: { reference },
      });
      const ps = res.paymentStatus?.toUpperCase();
      const status: PaymentStatus =
        ps === 'SUCCESSFUL' ? 'confirmed' : ps === 'FAILED' || ps === 'CANCELLED' ? 'failed' : 'unknown';
      return {
        reference,
        status,
        orderId: res.order?.id,
        order: res.order,
      };
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return { reference, status: 'unknown' };
      }
      return { reference, status: 'unknown' };
    }
  }

  await wait(1200);
  if (useSettingsStore.getState().simulatePaymentTimeout) {
    return { reference, status: 'unknown' };
  }
  return { reference, status: 'confirmed' };
}
