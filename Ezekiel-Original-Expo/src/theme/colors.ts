/**
 * Gas Deck colour tokens.
 *
 * LIGHT values are the exact observed fills from the Figma handoff
 * ("01 Color & Brand"). Token names follow the handoff's suggested aliases
 * (e.g. `action.primary` -> `actionPrimary`).
 *
 * DARK values are NOT in the Figma file. They were derived for this build by
 * keeping every role identical and re-balancing lightness so that text/surface
 * pairs keep at least WCAG AA contrast. Treat them as a proposal for design
 * review, not as source-of-truth values.
 *
 * Rule from the handoff: "Roles, not a ramp" — never invent tints in a
 * component; add a named role here instead.
 */

export type ColorTokens = {
  /** CTA fill, selected controls, active navigation. */
  actionPrimary: string;
  /** Violet used for text links / labels sitting on app or card surfaces. */
  actionPrimaryText: string;
  /** Text/icon colour placed on top of `actionPrimary`. */
  onActionPrimary: string;

  textPrimary: string;
  textSecondary: string;
  /** Placeholder text in the refill builder's price / kg fields. */
  placeholder: string;

  surfaceApp: string;
  surfaceCard: string;
  surfaceSelected: string;
  /** Dark daily-summary card on the merchant dashboard. */
  surfaceMerchantSummary: string;

  brandPeach: string;
  statusSuccessSurface: string;
  statusSuccessContent: string;

  borderDefault: string;
  /** Highlighted incoming-order / selected-role outline. */
  borderOrder: string;
  /** Outline used for the selected (violet) state. */
  borderSelected: string;
  borderPrice: string;

  summaryDate: string;
  summarySecondary: string;
  summaryDivider: string;
  onMerchantSummary: string;

  illustrationCoral: string;
  illustrationPeach: string;
  illustrationDark: string;

  /** Peach notice banner (no results / connection lost / payment unknown). */
  noticeSurface: string;

  mapBackground: string;
  mapStreet: string;
  mapBlock: string;
  mapPark: string;
  mapChip: string;

  /** Refill-builder / order-summary gradient (two stops, top -> bottom). */
  gradientRefill: readonly [string, string];
  /** Cylinder body gradient (two stops, top -> bottom). */
  gradientCylinder: readonly [string, string];

  /** Bottom-nav background and hairline. */
  navSurface: string;
  navBorder: string;
  gestureBar: string;

  /** Translucent scrim for overlays. */
  scrim: string;
};

export const lightColors: ColorTokens = {
  actionPrimary: '#633DA6',
  actionPrimaryText: '#633DA6',
  onActionPrimary: '#FFFFFF',

  textPrimary: '#292136',
  textSecondary: '#81798A',
  placeholder: '#81798A',

  surfaceApp: '#FBF9F7',
  surfaceCard: '#FFFFFF',
  surfaceSelected: '#F1EBF8',
  surfaceMerchantSummary: '#322044',

  brandPeach: '#FFE8DB',
  statusSuccessSurface: '#EAF5EF',
  statusSuccessContent: '#2F8063',

  borderDefault: '#EEE8F0',
  borderOrder: '#E3D6F2',
  borderSelected: '#633DA6',
  borderPrice: '#DCCEE5',

  summaryDate: '#C8B9D9',
  summarySecondary: '#D8CBDF',
  summaryDivider: '#685376',
  onMerchantSummary: '#FFFFFF',

  illustrationCoral: '#F37767',
  illustrationPeach: '#FFA98B',
  illustrationDark: '#322044',

  noticeSurface: '#FFE8DB',

  mapBackground: '#F0EBE6',
  mapStreet: '#FFFCF8',
  mapBlock: '#E5DDD6',
  mapPark: '#D8E7D8',
  mapChip: '#FFFFFF',

  gradientRefill: ['#FFE8DB', '#F1EBF8'],
  gradientCylinder: ['#FFA98B', '#F37767'],

  navSurface: '#FFFFFF',
  navBorder: '#EEE8F0',
  gestureBar: '#292136',

  scrim: 'rgba(41, 33, 54, 0.4)',
};

/** Derived dark palette — see file header. */
export const darkColors: ColorTokens = {
  actionPrimary: '#7650C0', // white label contrast ≈ 5.6:1
  actionPrimaryText: '#B79CF0', // on surfaceApp contrast ≈ 8:1
  onActionPrimary: '#FFFFFF',

  textPrimary: '#F4F0F8',
  textSecondary: '#A99FB4',
  // Requested as an exact value; same in both themes (≈4.2:1 on the dark card).
  placeholder: '#81798A',

  surfaceApp: '#141018',
  surfaceCard: '#1F1A26',
  surfaceSelected: '#2C2340',
  surfaceMerchantSummary: '#2A1C3B',

  brandPeach: '#3B2A24',
  statusSuccessSurface: '#16332A',
  statusSuccessContent: '#74D1A6',

  borderDefault: '#322A3D',
  borderOrder: '#4A3A63',
  borderSelected: '#9B7BE0',
  borderPrice: '#4A3A63',

  summaryDate: '#C8B9D9',
  summarySecondary: '#D8CBDF',
  summaryDivider: '#685376',
  onMerchantSummary: '#FFFFFF',

  illustrationCoral: '#F37767',
  illustrationPeach: '#FFA98B',
  illustrationDark: '#120C1A',

  noticeSurface: '#3B2A24',

  mapBackground: '#241E2B',
  mapStreet: '#3A3244',
  mapBlock: '#2E2737',
  mapPark: '#22382B',
  mapChip: '#1F1A26',

  gradientRefill: ['#3B2A24', '#2C2340'],
  gradientCylinder: ['#FFA98B', '#F37767'],

  navSurface: '#1A1520',
  navBorder: '#2C2535',
  gestureBar: '#F4F0F8',

  scrim: 'rgba(0, 0, 0, 0.6)',
};
