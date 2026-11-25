/**
 * Customer workspace: Home · Orders · Help · Account (04.4).
 * Guarded — only a signed-in customer can enter.
 */
import { Redirect, Tabs } from 'expo-router';
import { Headphones, House, ReceiptText, UserRound } from 'lucide-react-native';

import { createBottomNav } from '@/components/layout/BottomNav';
import { useSessionStore } from '@/store/sessionStore';
import { useTheme } from '@/theme';

const CustomerNav = createBottomNav([
  { route: 'home', label: 'Home', icon: House },
  { route: 'orders', label: 'Orders', icon: ReceiptText },
  { route: 'help', label: 'Help', icon: Headphones },
  { route: 'account', label: 'Account', icon: UserRound },
]);

export default function CustomerLayout() {
  const { colors } = useTheme();
  const user = useSessionStore((s) => s.user);
  if (!user || user.role !== 'customer') return <Redirect href="/" />;

  return (
    <Tabs
      tabBar={(props) => <CustomerNav {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surfaceApp } }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="help" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
