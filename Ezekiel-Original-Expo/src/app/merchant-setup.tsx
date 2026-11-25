/**
 * Merchant onboarding — business details captured after phone verification.
 * New merchants are "Pending verification" until Gas Deck checks their
 * licence; they can set up stock meanwhile.
 */
import { Redirect, router } from 'expo-router';
import { BadgeCheck, MapPin, Store } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Logo';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, TextField } from '@/components/ui';
import { useMerchantStore } from '@/store/merchantStore';
import { useSessionStore } from '@/store/sessionStore';

type Errors = Partial<Record<'businessName' | 'businessAddress' | 'form', string | null>>;

export default function MerchantSetupScreen() {
  const user = useSessionStore((s) => s.user);
  const profile = useMerchantStore((s) => s.profile);
  const completeOnboardingRemote = useMerchantStore((s) => s.completeOnboardingRemote);

  const [businessName, setBusinessName] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [licenceNumber, setLicenceNumber] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  if (!user || user.role !== 'merchant') return <Redirect href="/" />;
  if (profile) return <Redirect href="/merchant/home" />;

  const onSubmit = async () => {
    const next: Errors = {
      businessName: businessName.trim().length >= 3 ? null : 'Enter your business name.',
      businessAddress: businessAddress.trim().length >= 5 ? null : 'Enter where customers’ orders are dispatched from.',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSubmitting(true);
    try {
      await completeOnboardingRemote({
        businessName: businessName.trim(),
        businessAddress: businessAddress.trim(),
        licenceNumber: licenceNumber.trim() || undefined,
      });
      router.replace('/merchant/home');
    } catch {
      setErrors({ form: 'Could not set up your business. Check your connection and try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <BrandLockup />
      <View style={styles.intro}>
        <AppText variant="registrationHeading" accessibilityRole="header">
          Set up your business.
        </AppText>
        <AppText variant="body" color="textSecondary">
          Customers see these details when they choose a merchant.
        </AppText>
      </View>
      <TextField
        label="Business name"
        icon={Store}
        placeholder="Son And Father Oil & Gas"
        value={businessName}
        onChangeText={setBusinessName}
        error={errors.businessName}
        autoCapitalize="words"
        maxLength={80}
      />
      <TextField
        label="Dispatch address"
        icon={MapPin}
        placeholder="7 Market Road, Alakahia"
        value={businessAddress}
        onChangeText={setBusinessAddress}
        error={errors.businessAddress}
        maxLength={120}
        textContentType="fullStreetAddress"
      />
      <TextField
        label="LPG licence number (optional)"
        icon={BadgeCheck}
        placeholder="NMDPRA licence or CAC number"
        value={licenceNumber}
        onChangeText={setLicenceNumber}
        autoCapitalize="characters"
        maxLength={40}
      />
      <Card tone="selected" radius={18}>
        <AppText variant="caption" color="textSecondary">
          Gas Deck verifies every merchant before they’re shown as “Verified”.
        </AppText>
      </Card>
      {errors.form ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {errors.form}
        </AppText>
      ) : null}
      <Button label="Continue" onPress={onSubmit} loading={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 4 },
});
