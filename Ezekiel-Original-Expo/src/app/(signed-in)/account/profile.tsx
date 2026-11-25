/**
 * Edit profile — name, phone, email. (Changing phone/email will need
 * re-verification once the backend exists.)
 */
import { router } from 'expo-router';
import { Mail, Phone, User } from 'lucide-react-native';
import { useState } from 'react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, TextField } from '@/components/ui';
import { ENV, isDemoSessionToken } from '@/config/env';
import { updateProfileRemote } from '@/services/authService';
import { ApiError } from '@/services/http';
import { useSessionStore } from '@/store/sessionStore';
import {
  formatNationalPhone,
  LIMITS,
  normaliseNigerianPhone,
  validateEmail,
  validateFullName,
  validatePhone,
} from '@/utils/validation';

type Errors = Partial<Record<'fullName' | 'phone' | 'email' | 'form', string | null>>;

export default function ProfileScreen() {
  const user = useSessionStore((s) => s.user);
  const token = useSessionStore((s) => s.token);
  const updateProfile = useSessionStore((s) => s.updateProfile);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user ? formatNationalPhone(user.phone) : '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  // Merchants' "name" is their business name, edited in business settings.
  const isMerchant = user?.role === 'merchant';

  const onSave = async () => {
    const next: Errors = {
      fullName: isMerchant ? null : validateFullName(fullName),
      phone: validatePhone(phone),
      email: validateEmail(email),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSaving(true);
    try {
      const nationalPhone = normaliseNigerianPhone(phone) ?? phone;
      if (!ENV.useMocks && !isDemoSessionToken(token)) {
        const updated = await updateProfileRemote({
          ...(isMerchant ? {} : { fullName: fullName.trim() }),
          phone: nationalPhone,
        });
        updateProfile(updated);
      } else {
        await new Promise((r) => setTimeout(r, 600));
        updateProfile({
          ...(isMerchant ? {} : { fullName: fullName.trim() }),
          phone: nationalPhone,
          email: email.trim().toLowerCase(),
        });
      }
      router.back();
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : 'Could not save your profile changes.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Edit profile" />
      {!isMerchant ? (
        <TextField label="Full name" icon={User} value={fullName} onChangeText={setFullName} error={errors.fullName} autoComplete="name" maxLength={LIMITS.nameMax} />
      ) : null}
      <TextField
        label="Phone number"
        icon={Phone}
        prefix="+234"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={16}
      />
      <TextField
        label="Email address"
        icon={Mail}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        maxLength={LIMITS.emailMax}
      />
      {errors.form ? (
        <AppText variant="caption" color="illustrationCoral" accessibilityRole="alert">
          {errors.form}
        </AppText>
      ) : null}
      <Button label="Save changes" onPress={onSave} loading={saving} icon={null} />
    </Screen>
  );
}
