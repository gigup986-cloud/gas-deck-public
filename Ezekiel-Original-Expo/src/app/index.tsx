/** Entry route: sends the user to onboarding or their role's workspace. */
import { Redirect } from 'expo-router';

import { useMerchantStore } from '@/store/merchantStore';
import { useSessionStore } from '@/store/sessionStore';

export default function Index() {
  const user = useSessionStore((s) => s.user);
  const merchantProfile = useMerchantStore((s) => s.profile);

  if (!user) return <Redirect href="/welcome" />;
  if (user.role === 'merchant') {
    return <Redirect href={merchantProfile ? '/merchant/home' : '/merchant-setup'} />;
  }
  return <Redirect href="/customer/home" />;
}
