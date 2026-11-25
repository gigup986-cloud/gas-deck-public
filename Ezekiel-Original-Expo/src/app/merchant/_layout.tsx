/**
 * Merchant workspace: Home · Orders · Earnings · Account (04.4).
 * Guarded — only a signed-in merchant who finished business setup can enter.
 */
import { Redirect, Tabs } from 'expo-router';
import { ChartLine, House, ReceiptText, UserRound } from 'lucide-react-native';

import { createBottomNav } from '@/components/layout/BottomNav';
import { useMerchantStore } from '@/store/merchantStore';
import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme';

const MerchantNav = createBottomNav([
  { route: 'home', label: 'Home', icon: House },
  { route: 'orders', label: 'Orders', icon: ReceiptText },
  { route: 'earnings', label: 'Earnings', icon: ChartLine },
  { route: 'account', label: 'Account', icon: UserRound },
]);

export default function MerchantLayout() {
  const { colors } = useTheme();
  const user = useSessionStore((s) => s.user);
  const profile = useMerchantStore((s) => s.profile);
  if (!user || user.role !== 'merchant') return <Redirect href="/" />;
  if (!profile) return <Redirect href="/merchant-setup" />;

  return (
    <Tabs
      tabBar={(props) => <MerchantNav {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surfaceApp } }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="earnings" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
