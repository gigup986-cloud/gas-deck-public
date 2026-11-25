/**
 * Figma: "Create an Gas Deck account" (4:2209).
 *
 * Security notes:
 *  - The password lives only in this component's state and is cleared after
 *    submit; it is never put in a store, logged or persisted.
 *  - Inputs use platform autofill hints so password managers work.
 *  - Validation here is UX only — the server must re-validate.
 */
import { Link, router } from 'expo-router';
import { House, Lock, Mail, Phone, ShieldCheck, Store, User } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { BrandLockup } from '@/components/brand/Logo';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Checkbox, ChoiceCard, Icon, TextField } from '@/components/ui';
import { AuthError, register, type VerificationChannel } from '@/services/authService';
import { captureException } from '@/services/logger';
import { spacing } from '@/theme';
import type { UserRole } from '@/types/domain';
import {
  LIMITS,
  normaliseNigerianPhone,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '@/utils/validation';

type Errors = Partial<Record<'fullName' | 'phone' | 'email' | 'password' | 'consent' | 'form', string | null>>;

export default function RegisterScreen() {
  const [role, setRole] = useState<UserRole>('customer');
  const [channel, setChannel] = useState<VerificationChannel>('EMAIL');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const onSubmit = async () => {
    const next: Errors = {
      fullName: validateFullName(fullName),
      phone: validatePhone(phone),
      email: validateEmail(email),
      password: validatePassword(password),
      consent: consent ? null : 'Please accept the Terms and Privacy Policy to continue.',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      const national = normaliseNigerianPhone(phone) ?? phone;
      const { verificationId, channel: sentChannel, destination } = await register({
        fullName,
        phone: national,
        email,
        password,
        role,
        channel,
        consentAt: new Date().toISOString(),
      });
      setPassword('');
      // The account is active only after the delivered code is verified.
      router.push({
        pathname: '/verify',
        params: { verificationId, channel: sentChannel, destination, phone: national, email },
      });
    } catch (e) {
      captureException(e, { where: 'register' });
      setErrors({
        form: e instanceof AuthError ? e.message : 'We couldn’t create your account. Check your connection and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen gap={0} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <BrandLockup />
        <Link href="/login" accessibilityRole="link">
          <AppText variant="bodySmall" weight="bold" color="actionPrimaryText">
            Log in
          </AppText>
        </Link>
      </View>

      <View style={styles.intro}>
        <AppText variant="registrationHeading" accessibilityRole="header">
          A warmer welcome.
        </AppText>
        <AppText variant="body" color="textSecondary">
          Create your account. We’ll handle the gas.
        </AppText>
      </View>

      <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="I'm here to">
        <AppText variant="fieldLabel">I’m here to…</AppText>
        <View style={styles.roles}>
          <ChoiceCard title="Order gas" subtitle="Customer" icon={House} selected={role === 'customer'} onPress={() => setRole('customer')} />
          <ChoiceCard title="Sell gas" subtitle="Merchant" icon={Store} selected={role === 'merchant'} onPress={() => setRole('merchant')} />
        </View>
      </View>

      <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="Verification method">
        <AppText variant="fieldLabel">Verify your account with</AppText>
        <View style={styles.roles}>
          <ChoiceCard
            title="Email"
            subtitle="Recommended"
            icon={Mail}
            selected={channel === 'EMAIL'}
            onPress={() => setChannel('EMAIL')}
          />
          <ChoiceCard
            title="SMS"
            subtitle="Coming soon"
            icon={Phone}
            selected={false}
            disabled
            onPress={() => undefined}
          />
        </View>
      </View>

      <View style={styles.fields}>
        <TextField
          label="Full name"
          icon={User}
          placeholder="Amina Bello"
          value={fullName}
          onChangeText={setFullName}
          error={errors.fullName}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          maxLength={LIMITS.nameMax}
          returnKeyType="next"
          onSubmitEditing={() => phoneRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={phoneRef}
          label="Phone number"
          icon={Phone}
          prefix="+234"
          placeholder="801 234 5678"
          value={phone}
          onChangeText={setPhone}
          error={errors.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={16}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={emailRef}
          label="Email address"
          icon={Mail}
          placeholder="amina.bello@email.com"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          maxLength={LIMITS.emailMax}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={passwordRef}
          label="Password"
          icon={Lock}
          placeholder="Create a secure password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          password
          autoComplete="new-password"
          textContentType="newPassword"
          maxLength={LIMITS.passwordMax}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>

      <View style={styles.consent}>
        <Checkbox
          checked={consent}
          onToggle={() => setConsent((v) => !v)}
          label="I agree to the Terms of Service and Privacy Policy"
        >
          <AppText variant="micro" color="textSecondary">
            I agree to the{' '}
            <AppText variant="micro" weight="bold" color="actionPrimaryText" accessibilityRole="link" onPress={() => router.push('/legal/terms')}>
              Terms of Service
            </AppText>{' '}
            and{' '}
            <AppText variant="micro" weight="bold" color="actionPrimaryText" accessibilityRole="link" onPress={() => router.push('/legal/privacy')}>
              Privacy Policy
            </AppText>
            , including how Gas Deck uses my phone number and address to deliver my orders.
          </AppText>
        </Checkbox>
        {errors.consent ? (
          <AppText variant="micro" color="illustrationCoral" accessibilityRole="alert">
            {errors.consent}
          </AppText>
        ) : null}
      </View>

      {errors.form ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert" style={styles.formError}>
          {errors.form}
        </AppText>
      ) : null}

      <Button label="Create account" onPress={onSubmit} loading={submitting} style={styles.cta} />

      <View style={styles.safe}>
        <Icon icon={ShieldCheck} size={14} color="statusSuccessContent" />
        <AppText variant="micro" color="textSecondary">
          Your details stay safe with us.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  intro: { marginTop: 22, gap: 2 },
  section: { marginTop: 22, gap: 10 },
  roles: { flexDirection: 'row', gap: spacing.roleCardGap },
  fields: { marginTop: 22, gap: spacing.fieldGroupGap },
  consent: { marginTop: 22, gap: 6 },
  formError: { marginTop: 12 },
  cta: { marginTop: 13 },
  safe: { marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
