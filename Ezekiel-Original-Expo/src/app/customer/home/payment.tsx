/**
 * Refill step 4 — "How Would You Like to Pay?"
 *   Pay on Delivery selected  Figma "Payment method"           (32:7313)
 *   Pay Online selected       Figma "Payment / Online selected" (32:7816)
 *
 * No card or bank details are collected in-app. In the backend phase the
 * online option hands off to the payment provider's own checkout.
 */
import { Redirect, router } from 'expo-router';
import { CreditCard, Hash, Landmark, Phone, Smartphone, Truck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { SupportLink } from '@/components/layout/SupportLink';
import { OrderSummaryCard } from '@/components/refill/OrderSummaryCard';
import { MethodRow, PaymentOptionCard } from '@/components/refill/PaymentOption';
import { AppText, Button, TextField } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { usePlaceOrder } from '@/hooks/usePlaceOrder';
import { ApiError } from '@/services/http';
import { NetworkError, PaymentStatusUnknownError } from '@/services/errors';
import { createDemoReference, createPayment, initializeBackendPayment } from '@/services/paymentService';
import { useAddressStore } from '@/store/addressStore';
import { useOrdersStore } from '@/store/ordersStore';
import { useRefillQuote, useRefillStore, useSelectedMerchant } from '@/store/refillStore';
import { useSessionStore } from '@/store/sessionStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { OnlineMethod } from '@/types/domain';
import { formatNaira } from '@/utils/format';
import { normaliseNigerianPhone, validatePhone } from '@/utils/validation';

const ONLINE_METHODS: { id: OnlineMethod; label: string; icon: typeof CreditCard }[] = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'bank_transfer', label: 'Bank transfer', icon: Landmark },
  { id: 'ussd', label: 'USSD', icon: Hash },
  { id: 'mobile_money', label: 'Mobile money', icon: Smartphone },
];

export default function PaymentScreen() {
  const merchant = useSelectedMerchant();
  const quote = useRefillQuote();
  const address = useRefillStore((s) => s.address);
  const method = useRefillStore((s) => s.paymentMethod);
  const onlineMethod = useRefillStore((s) => s.onlineMethod);
  const contactPhone = useRefillStore((s) => s.contactPhone);
  const setPaymentMethod = useRefillStore((s) => s.setPaymentMethod);
  const setOnlineMethod = useRefillStore((s) => s.setOnlineMethod);
  const setContactPhone = useRefillStore((s) => s.setContactPhone);
  const setPayment = useRefillStore((s) => s.setPayment);
  const existingReference = useRefillStore((s) => s.paymentReference);
  const previousStatus = useRefillStore((s) => s.paymentStatus);
  const preferredPayment = useSettingsStore((s) => s.preferredPayment);
  const user = useSessionStore((s) => s.user);
  const token = useSessionStore((s) => s.token);
  const placeOrder = usePlaceOrder();

  const live = !ENV.useMocks && !isDemoSessionToken(token);

  // Start from the customer's saved preference (Account › Payment methods) and user phone.
  useEffect(() => {
    if (!existingReference) setPaymentMethod(preferredPayment);
    if (!contactPhone && user?.phone) setContactPhone(user.phone);
    // Only on first open of this checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!merchant) return <Redirect href="/customer/home" />;

  const onlineLabel = ONLINE_METHODS.find((m) => m.id === onlineMethod)?.label ?? 'Card';
  const ctaLabel =
    method === 'delivery'
      ? live
        ? 'Place pay-on-delivery order'
        : 'Review pay-on-delivery order'
      : live
        ? `Continue with ${onlineLabel}`
        : `Continue with ${onlineLabel} · demo`;

  const onContinue = async () => {
    const err = validatePhone(contactPhone);
    setPhoneError(err);
    setCheckoutError(null);
    if (err) return;

    if (live) {
      setSubmitting(true);
      try {
        const addressStore = useAddressStore.getState();
        let savedAddresses = addressStore.addresses;
        if (savedAddresses.length === 0) {
          savedAddresses = await addressStore.fetchAddresses().catch(() => []);
        }
        const matched = savedAddresses.find((a) => !a.isExample && a.line.trim().toLowerCase() === address.line.trim().toLowerCase());
        const targetAddress =
          matched ??
          (await addressStore.saveAddressRemote(undefined, {
            label: address.label || 'Delivery',
            line: address.line,
            landmarkNote: address.landmarkNote,
            area: address.area,
            state: address.state,
            latitude: address.latitude,
            longitude: address.longitude,
            isDefault: savedAddresses.length === 0,
          }));

        const created = await useOrdersStore.getState().createBackendOrder({
          vendorId: merchant.id,
          kg: quote.kg,
          deliveryAddressId: targetAddress.id,
          deliveryInstructions: address.landmarkNote,
          paymentMethod: method,
          onlineMethod: method === 'online' ? onlineMethod : undefined,
        });

        if (method === 'delivery') {
          useRefillStore.getState().resetFlow();
          router.dismissAll();
          router.navigate({ pathname: '/customer/orders/[orderId]', params: { orderId: created.id, placed: '1' } });
          return;
        }

        const init = await initializeBackendPayment(created.id);
        setPayment(init.reference, 'unknown', created.id, init.authorizationUrl);
        if (init.authorizationUrl) {
          Linking.openURL(init.authorizationUrl).catch(() => undefined);
        }
        router.replace('/customer/home/payment-status');
      } catch (e) {
        if (e instanceof ApiError) {
          setCheckoutError(e.message);
        } else if (e instanceof NetworkError) {
          setCheckoutError(e.message);
        } else {
          setCheckoutError('Could not place your order right now. Please try again.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Reuse the same reference on retries so the server can de-duplicate
    // (idempotency); a confirmed-failed payment starts a fresh one.
    const reference = existingReference && previousStatus !== 'failed' ? existingReference : createDemoReference();
    setPayment(reference, 'pending');
    setSubmitting(true);
    try {
      const result = await createPayment({
        orderReference: reference,
        method,
        onlineMethod: method === 'online' ? onlineMethod : undefined,
        contactPhone: normaliseNigerianPhone(contactPhone) ?? contactPhone,
      });
      placeOrder(result.reference, result.status);
    } catch (e) {
      if (e instanceof PaymentStatusUnknownError) {
        // Outcome unknown: never retry the charge — go to the status check screen.
        setPayment(e.reference, 'unknown');
        router.replace('/customer/home/payment-status');
      } else {
        setPhoneError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <PageHeader title="Payment method" demo progress={{ step: 4, total: 4 }} />
      <View style={styles.message}>
        <AppText variant="refillTitle" accessibilityRole="header">
          How Would You Like to Pay?
        </AppText>
        <AppText variant="caption" color="textSecondary">
          Choose the payment option that works best for you.
        </AppText>
      </View>

      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Payment method">
        <PaymentOptionCard
          letter="A"
          title="Pay on Delivery"
          description="Pay when your gas refill arrives."
          icon={Truck}
          iconTone="peach"
          selected={method === 'delivery'}
          onSelect={() => setPaymentMethod('delivery')}
        >
          {method === 'delivery' ? (
            <View style={styles.detail}>
              <View style={styles.totalRow}>
                <AppText variant="caption" weight="extraBold">
                  {live ? 'Total incl. delivery' : 'Sample total incl. delivery'}
                </AppText>
                <AppText variant="sectionTitle">{formatNaira(quote.total)}</AppText>
              </View>
              <AppText variant="micro">
                Cash or transfer on arrival; confirm payment with the merchant before sharing your 6-digit PIN.
              </AppText>
            </View>
          ) : null}
        </PaymentOptionCard>

        <PaymentOptionCard
          letter="B"
          title="Pay Online"
          description="Pay securely online before your order is delivered."
          icon={CreditCard}
          iconTone={method === 'online' ? 'card' : 'peach'}
          selected={method === 'online'}
          onSelect={() => setPaymentMethod('online')}
        >
          {method === 'online' ? (
            <View style={styles.methods} accessibilityRole="radiogroup" accessibilityLabel="Online method">
              <AppText variant="caption" weight="extraBold">
                {live ? 'Choose an online method' : 'Choose a sample online method'}
              </AppText>
              {ONLINE_METHODS.map((m) => (
                <MethodRow key={m.id} label={m.label} icon={m.icon} selected={onlineMethod === m.id} onSelect={() => setOnlineMethod(m.id)} />
              ))}
            </View>
          ) : (
            <AppText variant="caption" weight="bold" color="actionPrimaryText">
              Card · Bank transfer · USSD · Mobile money
            </AppText>
          )}
          <AppText variant="micro" color="textSecondary">
            {live
              ? 'Processed via Paystack test checkout. Gas Deck never collects card details directly.'
              : 'Illustrative methods only. Availability depends on your location, merchant and payment provider.'}
          </AppText>
        </PaymentOptionCard>
      </View>

      <OrderSummaryCard merchant={merchant} quote={quote} address={address} />

      <TextField
        label="Contact phone for delivery"
        icon={Phone}
        placeholder={live ? '0801 234 5678' : 'Add contact phone · demo only'}
        value={contactPhone}
        onChangeText={setContactPhone}
        error={phoneError}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={16}
      />

      {checkoutError ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {checkoutError}
        </AppText>
      ) : null}

      <Button label={ctaLabel} onPress={onContinue} loading={submitting} />
      {!live ? (
        <AppText variant="micro" color="textSecondary" align="center">
          Demo preview only. No charge, transfer or order is made from this design.
        </AppText>
      ) : null}
      <SupportLink />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { gap: 4 },
  options: { gap: 14 },
  detail: { gap: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  methods: { gap: 8 },
});
