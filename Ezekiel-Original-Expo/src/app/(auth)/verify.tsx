/**
 * Phone verification (SMS one-time code) after registration.
 * Not in the Figma file; built from the registration recipes.
 *
 * Uses the platform one-time-code autofill (iOS) / SMS retriever hint
 * (Android) so the code fills itself when the SMS arrives.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Mail, MessageSquareText } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, IconTile } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { AuthError, DEMO_OTP, OTP_LENGTH, resendOtp, verifyOtp } from '@/services/authService';
import { useAddressStore } from '@/store/addressStore';
import { useMerchantStore } from '@/store/merchantStore';
import { useNotificationsStore } from '@/store/notificationsStore';
import { useOrdersStore } from '@/store/ordersStore';
import { useSessionStore } from '@/store/sessionStore';
import { fontFamily, radii, useTheme } from '@/theme';
import { formatNationalPhone } from '@/utils/validation';

const RESEND_SECONDS = 30;

export default function VerifyScreen() {
  const { colors } = useTheme();
  const { verificationId, phone, channel, destination } = useLocalSearchParams<{
    verificationId: string;
    phone?: string;
    channel?: string;
    destination?: string;
  }>();
  const viaEmail = channel === 'EMAIL';
  const setSession = useSessionStore((s) => s.setSession);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (value = code) => {
    if (value.length !== OTP_LENGTH || !verificationId) return;
    setSubmitting(true);
    setError(null);
    try {
      const session = await verifyOtp(verificationId, value);
      setSession(session);
      if (!ENV.useMocks && !isDemoSessionToken(session.token)) {
        if (session.user.role === 'merchant') {
          await Promise.allSettled([
            useMerchantStore.getState().loadBackendMerchant(),
            useNotificationsStore.getState().fetchNotifications(),
          ]);
        } else {
          await Promise.allSettled([
            useAddressStore.getState().fetchAddresses(),
            useOrdersStore.getState().fetchOrders(),
            useNotificationsStore.getState().fetchNotifications(),
          ]);
        }
      }
      // The (auth) layout redirects to the right workspace once signed in.
      router.replace('/');
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Something went wrong. Try again.');
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  const onChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    if (digits.length === OTP_LENGTH) submit(digits);
  };

  const onResend = async () => {
    if (cooldown > 0 || !verificationId) return;
    setError(null);
    try {
      await resendOtp(verificationId);
      setResent(true);
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Couldn’t resend the code.');
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title={viaEmail ? 'Verify your email' : 'Verify your phone'} />
      <View style={styles.intro}>
        <IconTile icon={viaEmail ? Mail : MessageSquareText} tone="lavender" size={48} />
        <AppText variant="registrationHeading" accessibilityRole="header">
          Enter your code.
        </AppText>
        <AppText variant="body" color="textSecondary">
          {viaEmail
            ? `We sent a ${OTP_LENGTH}-digit code to ${destination ?? 'your email'}.`
            : `We sent a ${OTP_LENGTH}-digit code by SMS to +234 ${formatNationalPhone(phone ?? '')}.`}
        </AppText>
      </View>

      <TextInput
        value={code}
        onChangeText={onChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={viaEmail ? 'one-time-code' : 'sms-otp'}
        maxLength={OTP_LENGTH}
        autoFocus
        accessibilityLabel={`${OTP_LENGTH}-digit verification code`}
        placeholder={'•'.repeat(OTP_LENGTH)}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.code,
          { color: colors.textPrimary, backgroundColor: colors.surfaceCard, borderColor: error ? colors.illustrationCoral : colors.borderDefault },
        ]}
        maxFontSizeMultiplier={1.4}
      />
      {error ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}

      <Button label="Verify" onPress={() => submit()} loading={submitting} disabled={code.length !== OTP_LENGTH} />

      <Pressable onPress={onResend} disabled={cooldown > 0} accessibilityRole="button" hitSlop={8} aria-disabled={cooldown > 0}>
        <AppText variant="bodySmall" weight="bold" color={cooldown > 0 ? 'textSecondary' : 'actionPrimaryText'} align="center">
          {cooldown > 0 ? `Resend code in ${cooldown}s` : resent ? 'Code sent — resend again' : 'Resend code'}
        </AppText>
      </Pressable>

      {ENV.useMocks ? (
        <Card tone="selected" radius={18}>
          <AppText variant="caption" color="textSecondary">
            {`Demo: no code is delivered yet. Use ${DEMO_OTP}.`}
          </AppText>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 10, marginTop: 4 },
  code: {
    height: 60,
    borderWidth: 1.5,
    borderRadius: radii.control,
    textAlign: 'center',
    fontFamily: fontFamily.extraBold,
    fontSize: 26,
    letterSpacing: 12,
  },
});
