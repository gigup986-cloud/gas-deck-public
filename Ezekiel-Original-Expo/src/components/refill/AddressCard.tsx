/**
 * Delivery address card: pin icon, eyebrow ("DELIVER TO · HOME" /
 * "EXAMPLE ADDRESS · HOME"), street/landmark line and either an "Edit" link
 * or a chevron. Optional landmark note below (match confirmation).
 */
import { ChevronDown, MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useTheme } from '@/theme';
import type { DeliveryAddress } from '@/types/domain';

import { AppText } from '../ui/AppText';
import { Divider } from '../ui/Misc';
import { Icon } from '../ui/Icon';

type Props = {
  address: DeliveryAddress;
  /** "deliver" (dashboard) or "example" (refill flow). */
  eyebrow?: 'deliver' | 'example';
  action?: 'edit' | 'chevron';
  onPress?: () => void;
  showNote?: boolean;
};

export function AddressCard({ address, eyebrow = 'example', action = 'edit', onPress, showNote = false }: Props) {
  const { colors } = useTheme();
  const prefix = eyebrow === 'deliver' ? 'Deliver to' : address.isExample ? 'Example address' : 'Address';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${prefix}, ${address.label}: ${address.line}`}
      accessibilityHint={onPress ? 'Change delivery address' : undefined}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surfaceCard, borderColor: colors.borderDefault },
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={styles.row}>
        <Icon icon={MapPin} size={20} color="actionPrimaryText" />
        <View style={styles.text}>
          <AppText variant="eyebrow" color="textSecondary">
            {`${prefix} · ${address.label}`}
          </AppText>
          <AppText variant="bodySmall" weight="extraBold" numberOfLines={1}>
            {address.line}
          </AppText>
        </View>
        {action === 'edit' ? (
          <AppText variant="bodySmall" weight="bold" color="actionPrimaryText">
            Edit
          </AppText>
        ) : (
          <Icon icon={ChevronDown} size={17} />
        )}
      </View>
      {showNote && address.landmarkNote ? (
        <>
          <Divider style={styles.divider} color="transparent" />
          <AppText variant="caption" color="textSecondary">
            {address.landmarkNote}
          </AppText>
        </>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.control, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { flex: 1, gap: 2 },
  divider: { height: 6 },
});
