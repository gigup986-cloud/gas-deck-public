/**
 * App-wide "You're offline" strip, shown whenever the device loses its
 * connection (or the reviewer turns on "Simulate connection lost").
 */
import { useNetInfo } from '@react-native-community/netinfo';
import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme';

import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';

export function OfflineBanner() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const net = useNetInfo();
  const simulated = useSettingsStore((s) => s.simulateOffline);

  // isConnected is null while unknown — only show once we know we're offline.
  const offline = simulated || net.isConnected === false;
  if (!offline) return null;

  return (
    <View
      style={[styles.banner, { backgroundColor: colors.noticeSurface, paddingTop: insets.top + 6 }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon icon={WifiOff} size={16} color="illustrationCoral" />
      <AppText variant="caption" weight="bold">
        You’re offline. Some information may be out of date.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 6, paddingHorizontal: 16 },
});
