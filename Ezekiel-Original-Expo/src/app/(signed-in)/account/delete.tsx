/**
 * Delete account — required by Apple and Google for apps with sign-up.
 * Two-step confirmation (type DELETE) to prevent accidents.
 */
import { router } from 'expo-router';
import { Trash2, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, IconTile, TextField } from '@/components/ui';
import { deleteAccount } from '@/services/authService';
import { captureException } from '@/services/logger';
import { signOutEverywhere } from '@/store/reset';
import { useSessionStore } from '@/store/sessionStore';

const CONFIRM_WORD = 'DELETE';

export default function DeleteAccountScreen() {
  const token = useSessionStore((s) => s.token);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDelete = async () => {
    if (typed.trim().toUpperCase() !== CONFIRM_WORD || !token) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount(token);
      signOutEverywhere();
      router.replace('/welcome');
    } catch (e) {
      captureException(e, { where: 'delete-account' });
      setError('We couldn’t delete your account. Check your connection and try again.');
      setDeleting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title="Delete account" />
      <Card tone="notice" radius={18} style={styles.warn}>
        <IconTile icon={TriangleAlert} tone="card" />
        <View style={styles.flex}>
          <AppText variant="bodySmall" weight="extraBold">
            This can’t be undone
          </AppText>
          <AppText variant="caption" color="textSecondary">
            Your profile, saved addresses and order history will be permanently deleted. Records we must keep by law (e.g. payment receipts) are kept separately and anonymised.
          </AppText>
        </View>
      </Card>
      <TextField
        label={`Type ${CONFIRM_WORD} to confirm`}
        value={typed}
        onChangeText={setTyped}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={10}
        error={error}
      />
      <Button
        label="Delete my account"
        icon={Trash2}
        loading={deleting}
        disabled={typed.trim().toUpperCase() !== CONFIRM_WORD}
        onPress={onDelete}
      />
      <Button label="Keep my account" variant="secondary" icon={null} onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  warn: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1, gap: 2 },
});
