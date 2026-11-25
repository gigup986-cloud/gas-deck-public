/** Privacy Policy (draft — see src/content/legal.ts). Reachable signed in or out. */
import { PRIVACY } from '@/content/legal';
import { LegalScreen } from '@/screens/LegalScreen';

export default function PrivacyScreen() {
  return <LegalScreen doc={PRIVACY} />;
}
