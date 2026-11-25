/**
 * Client-side form validation.
 *
 * This improves UX only; the backend must re-validate everything. Messages are
 * placeholder copy — the handoff lists validation copy as "pending design".
 */

export type ValidationResult = string | null;

export const LIMITS = {
  nameMax: 80,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
  phoneDigits: 10, // national significant number after +234
  noteMax: 200,
} as const;

export function validateFullName(value: string): ValidationResult {
  const v = value.trim();
  if (!v) return 'Enter your full name.';
  if (v.length > LIMITS.nameMax) return 'Name is too long.';
  // Latin letters incl. accents (e.g. "Adébáyọ̀" fallbacks), apostrophes, hyphens.
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ̀-ͯ][A-Za-zÀ-ÖØ-öø-ÿ̀-ͯ'’\-. ]*$/.test(v)) {
    return 'Use letters only.';
  }
  if (v.split(/\s+/).length < 2) return 'Enter your first and last name.';
  return null;
}

/**
 * Normalises a Nigerian mobile number to its 10-digit national number.
 * Accepts "0801 234 5678", "801 234 5678", "+234 801 234 5678".
 */
export function normaliseNigerianPhone(value: string): string | null {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('234')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return /^[789][01]\d{8}$/.test(digits) ? digits : null;
}

export function validatePhone(value: string): ValidationResult {
  if (!value.trim()) return 'Enter your phone number.';
  return normaliseNigerianPhone(value) ? null : 'Enter a valid Nigerian mobile number.';
}

export function validateEmail(value: string): ValidationResult {
  const v = value.trim();
  if (!v) return 'Enter your email address.';
  if (v.length > LIMITS.emailMax) return 'Email is too long.';
  // Pragmatic check; the server performs the authoritative validation.
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'Enter a valid email address.';
}

export function validatePassword(value: string): ValidationResult {
  if (!value) return 'Create a password.';
  if (value.length < LIMITS.passwordMin) return `Use at least ${LIMITS.passwordMin} characters.`;
  if (value.length > LIMITS.passwordMax) return 'Password is too long.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use letters and numbers.';
  return null;
}

/** Formats 8012345678 → "801 234 5678" for display. */
export function formatNationalPhone(national: string): string {
  return national.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
}
