/**
 * Typography — "02 Typography" in the Figma handoff.
 *
 * Product typeface: Plus Jakarta Sans, weights 400–800.
 * Default line-height is 145 % with 0 tracking; the welcome headline alone
 * uses 114 % and −1.2 px tracking. Line heights below are the exact px values
 * listed in the handoff.
 */
import type { TextStyle } from 'react-native';

export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export type FontWeightName = keyof typeof fontFamily;

/** Line-height helper: every non-display size uses 145 %. */
const lh = (size: number) => Math.round(size * 1.45 * 100) / 100;

const style = (size: number, weight: FontWeightName, extra: TextStyle = {}): TextStyle => ({
  fontFamily: fontFamily[weight],
  fontSize: size,
  lineHeight: lh(size),
  letterSpacing: 0,
  ...extra,
});

/**
 * Named roles from the handoff. Use `weight` on <AppText> when a screen needs
 * one of the other observed combinations for a size (e.g. 13 SemiBold).
 */
export const typeScale = {
  /** 36 / 41.04 · 800 · −1.2 — "Keep the kitchen going." */
  welcomeHeadline: style(36, 'extraBold', { lineHeight: 41.04, letterSpacing: -1.2 }),
  /** 29 / 42.05 · 800 — "A warmer welcome." */
  registrationHeading: style(29, 'extraBold'),
  /** 28 / 40.6 · 800 — "You're in good hands." */
  matchingHeading: style(28, 'extraBold'),
  /** 26 / 37.7 · 800 — ₦148,000 */
  merchantMetric: style(26, 'extraBold'),
  /** 24 / 34.8 · 800 — "Running low?" and refill-flow page headings. */
  refillTitle: style(24, 'extraBold'),
  /** 23 / 33.35 · 800 — wordmark and customer total. */
  wordmark: style(23, 'extraBold'),
  /** 22 / 31.9 · 800 — match total. */
  matchTotal: style(22, 'extraBold'),
  /** 21 / 30.45 · 800 — "Hi, Ezekiel 👋" */
  greeting: style(21, 'extraBold'),
  /** 20 / 29 · 800 — merchant identity. */
  merchantIdentity: style(20, 'extraBold'),
  /** 19 / 27.55 · 800 — incoming order total. */
  orderTotal: style(19, 'extraBold'),
  /** 18 / 26.1 · 800 — section titles. */
  sectionTitle: style(18, 'extraBold'),
  /** 16 / 23.2 · 800 — match identity / refill heading. */
  cardHeading: style(16, 'extraBold'),
  /** 16 / 23.2 · 700 — page header label next to the back button. */
  pageLabel: style(16, 'bold'),
  /** 15 / 21.75 · 700 — primary CTA label. */
  cta: style(15, 'bold'),
  /** 14 / 20.3 · 400 — body and input text. */
  body: style(14, 'regular'),
  /** 13 / 18.85 · 400 — secondary body. */
  bodySmall: style(13, 'regular'),
  /** 12 / 17.4 · 700 — field labels. */
  fieldLabel: style(12, 'bold'),
  /** 12 / 17.4 · 400 */
  caption: style(12, 'regular'),
  /**
   * Microcopy. Figma uses 11 px; raised to 12 px for readability (handoff
   * 02.3 flags 10–11 px as an open accessibility question).
   */
  micro: style(12, 'regular'),
  /** 11 / 15.95 · 700 — status badges. */
  badge: style(11, 'bold'),
  /** Navigation labels. Figma: 10 px; raised to 11 px for readability. */
  nav: style(11, 'medium'),
  /** Uppercase eyebrow ("DELIVER TO · HOME"). Figma: 10 px; raised to 11 px. */
  eyebrow: style(11, 'medium', { textTransform: 'uppercase', letterSpacing: 0.2 }),
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof typeScale;
