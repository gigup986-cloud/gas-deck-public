/**
 * Refill pricing maths.
 *
 * Reference values from the design: 12.5 kg × ₦1,480/kg = ₦18,500,
 * + ₦1,500 delivery + ₦0 service = ₦20,000.
 *
 * These are client-side ESTIMATES for display only. In the backend phase the
 * server must be the authority on the charged amount — never send a
 * client-computed total as the price to charge.
 */
import type { RefillQuote } from '@/types/domain';

export const REFERENCE_PRICE_PER_KG = 1480;
export const REFERENCE_DELIVERY_FEE = 1500;
export const REFERENCE_SERVICE_FEE = 0;

/** Bounds keep obviously invalid input (0 kg, 10,000 kg) out of the UI. */
export const MIN_REFILL_KG = 1;
export const MAX_REFILL_KG = 50;

/** Rounds DOWN to the step so a converted budget is never exceeded. */
const floorTo = (value: number, step: number) => Math.floor(value / step + 1e-9) * step;

export function buildQuote(
  kg: number,
  pricePerKg = REFERENCE_PRICE_PER_KG,
  deliveryFee = REFERENCE_DELIVERY_FEE,
  serviceFee = REFERENCE_SERVICE_FEE,
): RefillQuote {
  const subtotal = Math.round(kg * pricePerKg);
  return { kg, pricePerKg, subtotal, deliveryFee, serviceFee, total: subtotal + deliveryFee + serviceFee };
}

/** Converts a naira budget into the largest 0.5 kg step it covers (clamped). */
export function kgForBudget(naira: number, pricePerKg = REFERENCE_PRICE_PER_KG): number {
  const kg = floorTo(naira / pricePerKg, 0.5);
  return clampKg(kg);
}

export function clampKg(kg: number): number {
  return Math.min(MAX_REFILL_KG, Math.max(MIN_REFILL_KG, kg));
}

/** Parses user-typed numbers like "18,500" or "12.5 kg". Returns NaN if invalid. */
export function parseNumericInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned || (cleaned.match(/\./g) ?? []).length > 1) return Number.NaN;
  return Number(cleaned);
}
