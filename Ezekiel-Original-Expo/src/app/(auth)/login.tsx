/**
 * Log in — not in the Figma file (only "Log in" links exist); built from the
 * registration recipes. Uses the auth service (mock until the backend phase).
 */
import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, OptionButton, TextField } from '@/components/ui';
import { ENV } from '@/config/env';
import { AuthError, login } from '@/services/authService';
import { useAddressStore } from '@/store/addressStore';
import { useMerchantStore } from '@/store/merchantStore';
import { useNotificationsStore } from '@/store/notificationsStore';
import { useOrdersStore } from '@/store/ordersStore';
import { useSessionStore } from '@/store/sessionStore';
import type { UserRole } from '@/types/domain';
import { LIMITS, validateEmail } from '@/utils/validation';

export default function LoginScreen() {
  const setSession = useSessionStore((s) => s.setSession);
  const signInDemo = useSessionStore((s) => s.signInDemo);
  const loadDemoMerchant = useMerchantStore((s) => s.loadDemo);
  const loadBackendMerchant = useMerchantStore((s) => s.loadBackendMerchant);

  const [role, setRole] = useState<UserRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const enterDemo = (r: UserRole) => {
    setPassword('');
    if (r === 'merchant') loadDemoMerchant();
    signInDemo(r);
    router.replace('/');
  };

  const onSubmit = async () => {
    const e = validateEmail(email) ?? (password ? null : 'Enter your password.');
    setError(e);
    if (e) return;
    setSubmitting(true);
    try {
      const session = await login(email, password, role);
      setPassword('');
      setSession(session);
      if (ENV.useMocks) {
        if (session.user.role === 'merchant') loadDemoMerchant();
      } else if (session.user.role === 'merchant') {
        await Promise.allSettled([
          loadBackendMerchant(),
          useNotificationsStore.getState().fetchNotifications(),
        ]);
      } else {
        await Promise.allSettled([
          useAddressStore.getState().fetchAddresses(),
          useOrdersStore.getState().fetchOrders(),
          useNotificationsStore.getState().fetchNotifications(),
        ]);
      }
      router.replace('/');
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'We couldn’t log you in. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Log in" />
      <View style={styles.intro}>
        <AppText variant="registrationHeading" accessibilityRole="header">
          Welcome back.
        </AppText>
        <AppText variant="body" color="textSecondary">
          Log in to order or sell cooking gas.
        </AppText>
      </View>

      <View style={styles.roles} accessibilityRole="radiogroup" accessibilityLabel="Log in as">
        <OptionButton label="Customer" selected={role === 'customer'} onPress={() => setRole('customer')} />
        <OptionButton label="Merchant" selected={role === 'merchant'} onPress={() => setRole('merchant')} />
      </View>

      <TextField
        label="Email address"
        icon={Mail}
        placeholder="amina.bello@email.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        maxLength={LIMITS.emailMax}
      />
      <TextField
        label="Password"
        icon={Lock}
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        password
        autoComplete="current-password"
        textContentType="password"
        maxLength={LIMITS.passwordMax}
        onSubmitEditing={onSubmit}
      />
      <Pressable onPress={() => router.push('/forgot-password')} accessibilityRole="link" hitSlop={8} style={styles.forgot}>
        <AppText variant="bodySmall" weight="bold" color="actionPrimaryText">
          Forgot password?
        </AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <Button label="Log in" onPress={onSubmit} loading={submitting} />

      <Pressable onPress={() => router.replace('/register')} accessibilityRole="link" hitSlop={8}>
        <AppText variant="bodySmall" weight="semiBold" color="actionPrimaryText" align="center">
          New to Gas Deck? Create an account
        </AppText>
      </Pressable>

      {ENV.useMocks ? (
        <Card tone="selected" radius={18} style={styles.demo}>
          <AppText variant="bodySmall" weight="extraBold">
            Demo access
          </AppText>
          <AppText variant="caption" color="textSecondary">
            Explore either workspace with placeholder data.
          </AppText>
          <View style={styles.demoRow}>
            <Button label="Customer" variant="secondary" icon={null} onPress={() => enterDemo('customer')} style={styles.flex} />
            <Button label="Merchant" variant="secondary" icon={null} onPress={() => enterDemo('merchant')} style={styles.flex} />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 8, marginTop: 8 },
  roles: { flexDirection: 'row', gap: 8 },
  forgot: { alignSelf: 'flex-end', marginTop: -6 },
  demo: { gap: 8 },
  demoRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  flex: { flex: 1 },
});
