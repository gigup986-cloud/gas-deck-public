/**
 * Opens tel:/mailto: links safely. Returns false when the device can't
 * handle them (e.g. a tablet without a phone app) so the UI can explain.
 */
import { Linking } from 'react-native';

export async function openExternal(url: string): Promise<boolean> {
  try {
    if (!(await Linking.canOpenURL(url))) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Dials a Nigerian number given its 10-digit national part or full +234 form. */
export function callPhone(phone: string): Promise<boolean> {
  const digits = phone.replace(/[^\d+]/g, '');
  const e164 = digits.startsWith('+') ? digits : `+234${digits.replace(/^0/, '')}`;
  return openExternal(`tel:${e164}`);
}
