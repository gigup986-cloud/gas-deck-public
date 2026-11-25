/**
 * Layout & geometry — "03 Layout & Geometry" in the Figma handoff.
 *
 * There is deliberately no normalised 8-pt scale: the handoff asks to keep the
 * measured, context-specific values. Each constant is named after the context
 * it was observed in so it is obvious where it belongs.
 */

/** 402 px reference viewport the artwork was drawn at. */
export const REFERENCE_WIDTH = 402;

export const spacing = {
  navIconLabel: 4,
  chipGap: 8,
  buttonIconLabel: 10,
  roleCardGap: 10,
  inputIconText: 12,
  fieldGroupGap: 13,
  roleCardPadding: 14,
  reassurancePadding: 14,
  inputHorizontal: 15,
  merchantProfilePadding: 16,
  orderCardPadding: 17,
  refillSectionGap: 18,
  merchantSummaryPadding: 19,
  refillPadding: 20,
  /** Main screen gutter: 402 − 24 × 2 = 354 px content. */
  gutter: 24,
  statusBarGutter: 28,
} as const;

export const radii = {
  /** Small inner chips inside illustrations / map tags. */
  xs: 8,
  sizeChip: 13,
  avatar: 14,
  /** Inputs, buttons, role cards, address card. */
  control: 16,
  reassurance: 18,
  /** Refill, merchant summary, order and map cards. */
  card: 24,
  photo: 32,
  pill: 99,
} as const;

export const sizes = {
  ctaHeight: 54,
  inputHeight: 51,
  optionHeight: 48,
  iconButton: 40,
  backButton: 36,
  avatar: 42,
  navHeight: 64,
  navIcon: 21,
  ctaIcon: 19,
  inputIcon: 18,
  badgeHeight: 28,
  /** Logo slot in every header (40 × 44). */
  logoSlot: { width: 40, height: 44 },
} as const;

export const borders = {
  /** Default 1 px outline (#EEE8F0 in light). */
  hairline: 1,
  /** Selected role / highlighted order outline. */
  selected: 1.5,
} as const;

/** Lucide icon stroke observed across the source glyphs. */
export const ICON_STROKE = 1.8;
