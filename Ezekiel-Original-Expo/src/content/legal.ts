/**
 * DRAFT Terms of Service and Privacy Policy.
 *
 * ⚠️ Starting-point text only, written to reflect how the app actually uses
 * data. It is NOT legal advice and must be reviewed by a lawyer familiar with
 * the Nigeria Data Protection Act 2023 (NDPA) and LPG retail rules before
 * launch. The stores require a public privacy-policy URL as well.
 */
import { SUPPORT } from '@/config/support';

export type LegalDocument = {
  title: string;
  updated: string;
  sections: { heading: string; body: string[] }[];
};

export const TERMS: LegalDocument = {
  title: 'Terms of Service',
  updated: 'October 2026 (draft)',
  sections: [
    {
      heading: '1. About Gas Deck',
      body: [
        'Gas Deck is a marketplace that connects customers with independent, verified LPG (cooking gas) merchants. Merchants sell and deliver the gas; Gas Deck provides the app, ordering and payment tools.',
      ],
    },
    {
      heading: '2. Your account',
      body: [
        'You must give accurate details and verify your phone number. Keep your password private — you are responsible for activity on your account.',
        'You can delete your account at any time from Account › Delete account.',
      ],
    },
    {
      heading: '3. Orders, prices and delivery',
      body: [
        'Prices are set by each merchant and shown before you confirm. Delivery estimates are estimates, not guarantees.',
        'You can cancel an order until the merchant marks it as on the way.',
      ],
    },
    {
      heading: '4. Payments',
      body: [
        'You can pay on delivery or online. Online payments are processed by our payment provider; Gas Deck never stores your full card details.',
        'If a payment’s status is unclear, do not pay again — check the payment status or contact support so you are not charged twice.',
      ],
    },
    {
      heading: '5. Safety',
      body: [
        'Only accept cylinders that are sealed and undamaged. If you smell gas, close the valve, ventilate the area, avoid flames and switches, and leave before calling for help.',
      ],
    },
    {
      heading: '6. Merchants',
      body: [
        'Merchants must hold the licences required to store and sell LPG, keep accurate stock and prices, and deliver safely. Gas Deck may suspend merchants who don’t.',
      ],
    },
    {
      heading: '7. Contact',
      body: [`Questions about these terms: ${SUPPORT.email} or ${SUPPORT.phoneDisplay}.`],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  title: 'Privacy Policy',
  updated: 'October 2026 (draft)',
  sections: [
    {
      heading: 'What we collect',
      body: [
        'Account details: name, phone number, email, and (for merchants) business name, dispatch address and licence number.',
        'Order details: delivery addresses and landmarks, order history, ratings and payment status. Card details are handled by our payment provider, not stored by Gas Deck.',
        'Location: only when you choose “Use my current location”, to fill in your delivery address.',
      ],
    },
    {
      heading: 'How we use it',
      body: [
        'To deliver your orders: your name, phone number and delivery address are shared with the merchant fulfilling your order.',
        'To keep the service safe, prevent fraud and provide support.',
        'To send order updates. We don’t sell your personal data.',
      ],
    },
    {
      heading: 'Your rights',
      body: [
        'Under the Nigeria Data Protection Act you can ask to access, correct or delete your data, and withdraw consent. You can delete your account in the app at Account › Delete account.',
      ],
    },
    {
      heading: 'Security and retention',
      body: [
        'Sign-in tokens are stored in your phone’s secure storage. We keep order records only as long as the law and our accounting require, then delete or anonymise them.',
      ],
    },
    {
      heading: 'Contact',
      body: [`Privacy questions or requests: ${SUPPORT.email}.`],
    },
  ],
};
