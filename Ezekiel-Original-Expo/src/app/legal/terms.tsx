/** Terms of Service (draft — see src/content/legal.ts). Reachable signed in or out. */
import { TERMS } from '@/content/legal';
import { LegalScreen } from '@/screens/LegalScreen';

export default function TermsScreen() {
  return <LegalScreen doc={TERMS} />;
}
