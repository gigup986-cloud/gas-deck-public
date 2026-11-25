/**
 * Saved addresses. Two modes:
 *  - manage (Account › Saved addresses): edit, delete, set default
 *  - select (?select=1, from the dashboard / refill flow): tap to deliver there
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Check, MapPin, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageHeader } from '@/components/layout/PageHeader';
import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Icon } from '@/components/ui';
import { useAddressStore } from '@/store/addressStore';
import { useRefillStore } from '@/store/refillStore';
import { borders, radii, useTheme } from '@/theme';
import type { SavedAddress } from '@/types/domain';

export default function AddressesScreen() {
  const { colors } = useTheme();
  const { select } = useLocalSearchParams<{ select?: string }>();
  const selecting = select === '1';

  const addresses = useAddressStore((s) => s.addresses);
  const fetchAddresses = useAddressStore((s) => s.fetchAddresses);
  const current = useRefillStore((s) => s.address);
  const setRefillAddress = useRefillStore((s) => s.setAddress);
  const clearDeviceLocation = useRefillStore((s) => s.setDeviceLocation);

  useEffect(() => {
    fetchAddresses().catch(() => undefined);
  }, [fetchAddresses]);

  const choose = (a: SavedAddress) => {
    // Selecting a saved address is an explicit switch to manual location.
    // Keep no previous GPS fix that could still be labelled as source=gps.
    clearDeviceLocation(null);
    setRefillAddress({
      label: a.label,
      line: a.line,
      landmarkNote: a.landmarkNote,
      area: a.area,
      state: a.state,
      latitude: a.latitude,
      longitude: a.longitude,
      isExample: a.isExample,
    });
    router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <PageHeader title={selecting ? 'Deliver to' : 'Saved addresses'} />
      <AppText variant="caption" color="textSecondary">
        {selecting ? 'Choose where this refill should go.' : 'Use landmarks and the nearest junction — no postcode needed.'}
      </AppText>

      {addresses.map((a) => {
        const active = selecting && a.line === current.line && a.label === current.label;
        return (
          <Pressable
            key={a.id}
            onPress={() => (selecting ? choose(a) : router.push({ pathname: '/account/address-edit', params: { id: a.id } }))}
            accessibilityRole="button"
            accessibilityLabel={`${a.label}: ${a.line}${a.isDefault ? ', default' : ''}`}
            accessibilityHint={selecting ? 'Deliver to this address' : 'Edit this address'}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: active ? colors.surfaceSelected : colors.surfaceCard,
                borderColor: active ? colors.borderSelected : colors.borderDefault,
                borderWidth: active ? borders.selected : borders.hairline,
              },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Icon icon={MapPin} size={20} color="actionPrimaryText" />
            <View style={styles.flex}>
              <View style={styles.titleRow}>
                <AppText variant="eyebrow" color="textSecondary">
                  {a.label}
                </AppText>
                {a.isDefault ? <Badge label="Default" tone="lavender" /> : null}
              </View>
              <AppText variant="bodySmall" weight="extraBold">
                {a.line}
              </AppText>
              {a.landmarkNote ? (
                <AppText variant="micro" color="textSecondary">
                  {a.landmarkNote}
                </AppText>
              ) : null}
            </View>
            {active ? <Icon icon={Check} size={20} color="actionPrimaryText" /> : null}
            {!selecting ? (
              <AppText variant="caption" weight="bold" color="actionPrimaryText">
                Edit
              </AppText>
            ) : null}
          </Pressable>
        );
      })}

      <Button label="Add a new address" variant="secondary" icon={Plus} onPress={() => router.push('/account/address-edit')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radii.control },
  flex: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
