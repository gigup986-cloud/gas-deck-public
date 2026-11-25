/** Admin-only merchant application review. Backend enforces ADMIN role too. */
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, TextField } from '@/components/ui';
import {
  approveMerchantApplication,
  getAdminApplication,
  getAdminApplications,
  rejectMerchantApplication,
  type AdminApplication,
  type AdminApplicationDetail,
} from '@/services/merchantApplicationService';
import { useSessionStore } from '@/store/sessionStore';

export default function AdminMerchantApplicationsScreen() {
  const role = useSessionStore((s) => s.user?.role);
  const isAdmin = String(role ?? '').toUpperCase() === 'ADMIN';
  const [items, setItems] = useState<AdminApplication[]>([]);
  const [selected, setSelected] = useState<AdminApplicationDetail | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setItems(await getAdminApplications('PENDING'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load applications.');
    }
  }, [isAdmin]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const open = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      setSelected(await getAdminApplication(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open application.');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (action: 'approve' | 'reject') => {
    if (!selected) return;
    if (action === 'reject' && reason.trim().length < 5) {
      setError('Enter a rejection reason of at least 5 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (action === 'approve') await approveMerchantApplication(selected.id);
      else await rejectMerchantApplication(selected.id, reason.trim());
      setSelected(null);
      setReason('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Review action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <Screen>
        <PageHeader title="Merchant applications" />
        <AppText variant="refillTitle">Administrator access required</AppText>
        <AppText variant="caption" color="textSecondary">
          Only an authenticated administrator may review merchant applications.
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader title="Merchant applications" />
      <ScrollView style={styles.scroll}>
        <AppText variant="refillTitle" accessibilityRole="header">
          Pending applications
        </AppText>
        {error ? <AppText variant="caption" color="illustrationCoral">{error}</AppText> : null}
        {items.length === 0 ? (
          <AppText variant="caption" color="textSecondary">No pending applications.</AppText>
        ) : null}
        {items.map((item) => (
          <View key={item.id} style={styles.row}>
            <AppText variant="body" weight="bold">{item.businessName}</AppText>
            <AppText variant="caption" color="textSecondary">
              {item.applicant.fullName} · {item.applicant.email}
            </AppText>
            <Button label="Review" variant="secondary" loading={busy} onPress={() => void open(item.id)} />
          </View>
        ))}
        {selected ? (
          <View style={styles.detail}>
            <AppText variant="sectionTitle">{selected.businessName}</AppText>
            <AppText variant="caption">
              {selected.address}, {selected.area} · {selected.phone}
            </AppText>
            <AppText variant="caption">
              ₦{selected.pricePerKg}/kg · ₦{selected.deliveryFee} delivery · sizes {selected.supportedSizes.join(', ')} kg
            </AppText>
            {selected.nmdpraLicense ? (
              <AppText variant="caption">Licence: {selected.nmdpraLicense}</AppText>
            ) : null}
            <TextField label="Rejection reason" value={reason} onChangeText={setReason} multiline />
            <View style={styles.actions}>
              <Button label="Approve & verify" loading={busy} onPress={() => void decide('approve')} />
              <Button label="Reject" variant="secondary" loading={busy} onPress={() => void decide('reject')} />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, gap: 10 },
  row: { gap: 4, paddingVertical: 8 },
  detail: { gap: 6, paddingVertical: 12 },
  actions: { gap: 8, flexDirection: 'row', flexWrap: 'wrap' },
});
