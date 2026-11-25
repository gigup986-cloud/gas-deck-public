/**
 * "Need help? Contact support · Call or chat" — shown at the foot of every
 * refill-flow screen. Navigates to the Help tab.
 */
import { router } from 'expo-router';
import { Headphones } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';

export function SupportLink() {
  return (
    <Pressable
      onPress={() => router.navigate('/customer/help')}
      accessibilityRole="link"
      accessibilityLabel="Need help? Contact support by call or chat"
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
      hitSlop={8}
    >
      <Icon icon={Headphones} size={18} color="actionPrimaryText" />
      <AppText variant="bodySmall" weight="bold" color="actionPrimaryText">
        Need help? Contact support · Call or chat
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
