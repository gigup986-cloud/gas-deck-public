/** Customer -> merchant application. No immediate verification is granted. */
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, TextField } from '@/components/ui';
import { submitMerchantApplication } from '@/services/merchantApplicationService';
import { useSessionStore } from '@/store/sessionStore';

export default function MerchantApplyScreen() {
  const user = useSessionStore((s) => s.user);
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [pricePerKg, setPricePerKg] = useState('1250');
  const [deliveryFee, setDeliveryFee] = useState('900');
  const [sizes, setSizes] = useState('12.5, 25');
  const [stateCode, setStateCode] = useState('RI');
  const [lgaSlug, setLgaSlug] = useState('port-harcourt');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setMessage(null);
    const parsedSizes = sizes
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const price = Number(pricePerKg);
    const fee = Number(deliveryFee);
    if (!businessName.trim() || !address.trim() || !area.trim() || parsedSizes.length === 0) {
      setError('Complete the business name, address, area and at least one cylinder size.');
      return;
    }
    if (!Number.isInteger(price) || price <= 0 || !Number.isInteger(fee) || fee < 0) {
      setError('Price per kg must be a positive whole number and delivery fee cannot be negative.');
      return;
    }
    setSubmitting(true);
    try {
      await submitMerchantApplication({
        businessName: businessName.trim(),
        address: address.trim(),
        area: area.trim(),
        phone: phone.trim(),
        deliveryTimeMin: '10 - 15 min',
        pricePerKg: price,
        deliveryFee: fee,
        supportedSizes: parsedSizes,
        deliveryRadiusKm: 10,
        stateCode: stateCode.trim().toUpperCase(),
        lgaSlug: lgaSlug.trim(),
      });
      setMessage('Application submitted. An administrator will review it; you will remain a customer until approved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Application could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <PageHeader title="Become a gas merchant" />
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <AppText variant="refillTitle" accessibilityRole="header">
          Tell us about your plant
        </AppText>
        <AppText variant="caption" color="textSecondary">
          Your customer account and order history stay intact. An administrator reviews every application.
        </AppText>
        <TextField label="Business name" value={businessName} onChangeText={setBusinessName} />
        <TextField label="Business address" value={address} onChangeText={setAddress} />
        <TextField label="Area" value={area} onChangeText={setArea} />
        <TextField label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextField label="Price per kg (₦)" value={pricePerKg} onChangeText={setPricePerKg} keyboardType="numeric" />
        <TextField label="Delivery fee (₦)" value={deliveryFee} onChangeText={setDeliveryFee} keyboardType="numeric" />
        <TextField label="Cylinder sizes (comma separated kg)" value={sizes} onChangeText={setSizes} />
        <TextField label="State code" value={stateCode} onChangeText={setStateCode} />
        <TextField label="LGA slug" value={lgaSlug} onChangeText={setLgaSlug} />
        {error ? <AppText variant="caption" color="illustrationCoral">{error}</AppText> : null}
        {message ? <AppText variant="caption" color="actionPrimaryText">{message}</AppText> : null}
        <View style={styles.actions}>
          <Button label="Submit application" loading={submitting} onPress={() => void submit()} />
          <Button label="Back to account" variant="secondary" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  actions: { gap: 10, paddingTop: 8 },
});
