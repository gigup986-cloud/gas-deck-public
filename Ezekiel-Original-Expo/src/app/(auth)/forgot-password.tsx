/**
 * Forgot password — sends a reset link. Always shows the same confirmation,
 * whether or not the email has an account, so the screen can't be used to
 * discover who is registered.
 */
import { Mail, MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, IconTile, TextField } from '@/components/ui';
import { requestPasswordReset } from '@/services/authService';
import { LIMITS, validateEmail } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    const e = validateEmail(email);
    setError(e);
    if (e) return;
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim().toLowerCase());
      setSent(true);
    } catch {
      setError('We couldn’t send the email. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Reset password" />
      <View style={styles.intro}>
        <AppText variant="registrationHeading" accessibilityRole="header">
          Forgot your password?
        </AppText>
        <AppText variant="body" color="textSecondary">
          Enter your email and we’ll send you a link to set a new one.
        </AppText>
      </View>

      {sent ? (
        <Card tone="success" radius={18} style={styles.sent}>
          <IconTile icon={MailCheck} tone="success" />
          <View style={styles.flex}>
            <AppText variant="bodySmall" weight="extraBold" color="statusSuccessContent">
              Check your email
            </AppText>
            <AppText variant="caption" color="textSecondary">
              If an account exists for that address, a reset link is on its way. It expires in 30 minutes.
            </AppText>
          </View>
        </Card>
      ) : (
        <>
          <TextField
            label="Email address"
            icon={Mail}
            placeholder="amina.bello@email.com"
            value={email}
            onChangeText={setEmail}
            error={error}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={LIMITS.emailMax}
            onSubmitEditing={onSubmit}
          />
          <Button label="Send reset link" onPress={onSubmit} loading={submitting} />
        </>
      )}
      <Button label="Back to log in" variant="secondary" icon={null} onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 8, marginTop: 8 },
  sent: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
});
