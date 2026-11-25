/**
 * Display formatting helpers. Pure functions — safe to unit-test.
 */

/** Adds thousands separators without relying on Intl (consistent across engines). */
export function groupThousands(value: number): string {
  const [whole, fraction] = Math.abs(value).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = value < 0 ? '-' : '';
  return fraction === '00' ? `${sign}${grouped}` : `${sign}${grouped}.${fraction}`;
}

/** ₦20,000 — currency is NGN throughout the design. */
export function formatNaira(amount: number): string {
  return `₦${groupThousands(Math.round(amount * 100) / 100)}`;
}

/** 12.5 kg — weights are always kg. */
export function formatKg(kg: number): string {
  return `${Number.isInteger(kg) ? kg : kg.toFixed(1).replace(/\.0$/, '')} kg`;
}

/** "5–10 min" */
export function formatEta([min, max]: readonly [number, number]): string {
  return `${min}–${max} min`;
}

/** "1.2 km" / "85 m" for nearby plants where tenths of a km are not useful. */
export function formatDistance(km: number): string {
  if (km > 0 && km < 0.1) return `${Math.max(1, Math.round(km * 1000))} m`;
  return `${km.toFixed(1).replace(/\.0$/, '')} km`;
}

/** "AB" from "Amina Bello" */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** First name for greetings. */
export function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}
