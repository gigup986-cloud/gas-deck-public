/**
 * Add / edit a saved address (?id= to edit). Supports "Use my current
 * location" and a free-text landmark for the rider.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { LocateFixed, MapPin, Navigation, Tag, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Button, Checkbox, OptionButton, TextField } from '@/components/ui';
import { getCurrentAddress, LocationError } from '@/services/locationService';
import { useAddressStore } from '@/store/addressStore';
import { useRefillStore } from '@/store/refillStore';
import { LIMITS } from '@/utils/validation';

const LABELS = ['Home', 'Work', 'Other'] as const;

export default function AddressEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useAddressStore((s) => s.addresses.find((a) => a.id === id));
  const saveAddressRemote = useAddressStore((s) => s.saveAddressRemote);
  const removeAddressRemote = useAddressStore((s) => s.removeAddressRemote);
  const count = useAddressStore((s) => s.addresses.length);
  const refillAddress = useRefillStore((s) => s.address);
  const setRefillAddress = useRefillStore((s) => s.setAddress);

  const [label, setLabel] = useState(existing?.label ?? 'Home');
  const [line, setLine] = useState(existing?.line ?? '');
  const [note, setNote] = useState(existing?.landmarkNote ?? '');
  const [coords, setCoords] = useState<{ area?: string; state?: string; latitude?: number; longitude?: number }>(() => ({
    area: existing?.area,
    state: existing?.state,
    latitude: existing?.latitude,
    longitude: existing?.longitude,
  }));
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? count === 0);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const useLocation = async () => {
    setLocating(true);
    setError(null);
    try {
      const place = await getCurrentAddress();
      setLine(place.line);
      setCoords({
        area: place.area,
        state: place.state,
        latitude: place.latitude,
        longitude: place.longitude,
      });
    } catch (e) {
      setError(e instanceof LocationError ? e.message : 'We couldn’t get your location.');
    } finally {
      setLocating(false);
    }
  };

  const onSave = async () => {
    const trimmed = line.trim();
    if (trimmed.length < 3) {
      setError('Enter a street, area or landmark.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const input = {
        label,
        line: trimmed,
        landmarkNote: note.trim() || undefined,
        area: coords.area,
        state: coords.state,
        latitude: coords.latitude,
        longitude: coords.longitude,
        isDefault,
      };
      const saved = await saveAddressRemote(existing?.id, input);
      if (existing && refillAddress.line === existing.line) {
        setRefillAddress({ ...saved, isExample: false });
      } else if (!existing && saved.isDefault) {
        setRefillAddress({ ...saved, isExample: false });
      }
      router.back();
    } catch {
      setError('Could not save this address. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title={existing ? 'Edit address' : 'New address'} />

      <View style={styles.labels} accessibilityRole="radiogroup" accessibilityLabel="Address label">
        {LABELS.map((l) => (
          <OptionButton key={l} label={l} icon={Tag} selected={label === l} onPress={() => setLabel(l)} />
        ))}
      </View>

      <Button label="Use my current location" variant="secondary" icon={LocateFixed} loading={locating} onPress={useLocation} />

      <TextField
        label="Street or landmark"
        icon={MapPin}
        value={line}
        onChangeText={setLine}
        error={error}
        placeholder="24 Blueroof, Alakahia"
        maxLength={LIMITS.nameMax}
        autoComplete="street-address"
        textContentType="fullStreetAddress"
      />
      <TextField
        label="Directions for the rider"
        icon={Navigation}
        value={note}
        onChangeText={setNote}
        placeholder="Blue gate, opposite the community market"
        maxLength={LIMITS.noteMax}
        multiline
      />
      <Checkbox checked={isDefault} onToggle={() => setIsDefault((v) => !v)} label="Use as my default address">
        <AppText variant="bodySmall">Use as my default address</AppText>
      </Checkbox>

      <Button label="Save address" onPress={onSave} loading={saving} icon={null} />

      {existing && count > 1 ? (
        confirmDelete ? (
          <View style={styles.confirm}>
            <AppText variant="caption" color="textSecondary">
              Delete this address?
            </AppText>
            <View style={styles.row}>
              <Button label="Keep" variant="secondary" icon={null} onPress={() => setConfirmDelete(false)} style={styles.flex} />
              <Button
                label="Delete"
                icon={Trash2}
                loading={saving}
                onPress={async () => {
                  setSaving(true);
                  try {
                    await removeAddressRemote(existing.id);
                    router.back();
                  } catch {
                    setError('Could not delete this address.');
                    setSaving(false);
                  }
                }}
                style={styles.flex}
              />
            </View>
          </View>
        ) : (
          <Button label="Delete address" variant="ghost" icon={Trash2} onPress={() => setConfirmDelete(true)} />
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', gap: 8 },
  confirm: { gap: 8 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
