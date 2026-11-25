/**
 * Turns a successful checkout into an order: records it, clears the refill
 * steps (keeping the address) and opens the live order screen.
 * Shared by the payment screen and the payment-status check.
 */
import { router } from 'expo-router';
import { useCallback } from 'react';

import { useOrdersStore } from '@/store/ordersStore';
import { useRefillQuote, useRefillStore, useSelectedMerchant } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';
import type { PaymentStatus } from '@/types/domain';
import { normaliseNigerianPhone } from '@/utils/validation';

export function usePlaceOrder() {
  const user = useSessionStore((s) => s.user);
  const merchant = useSelectedMerchant();
  const quote = useRefillQuote();
  const placeOrder = useOrdersStore((s) => s.placeOrder);

  return useCallback(
    (reference: string, paymentStatus: PaymentStatus) => {
      const refill = useRefillStore.getState();
      if (!user || !merchant) return;
      const order = placeOrder({
        reference,
        user,
        merchant,
        quote,
        address: refill.address,
        contactPhone: normaliseNigerianPhone(refill.contactPhone) ?? refill.contactPhone,
        paymentMethod: refill.paymentMethod,
        onlineMethod: refill.paymentMethod === 'online' ? refill.onlineMethod : undefined,
        paymentStatus,
      });
      refill.resetFlow();
      // Leave the refill steps so Home returns to the dashboard.
      router.dismissAll();
      router.navigate({ pathname: '/customer/orders/[orderId]', params: { orderId: order.id, placed: '1' } });
    },
    [merchant, placeOrder, quote, user],
  );
}
