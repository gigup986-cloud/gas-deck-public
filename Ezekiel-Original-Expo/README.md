# Gas Deck — Mobile Frontend

React Native (Expo SDK 58, Expo Router, TypeScript) frontend for Gas Deck, an LPG
cooking-gas ordering app for customers and merchants. It's built from the Figma
file **gas-deck** (`2WrgJydNNX7cMCmOY0szRy`).

> **Scope: frontend only.** All data comes from mock services in `src/services`,
> seeded from `src/data`. Nothing is charged, ordered or sent anywhere. Setting
> `EXPO_PUBLIC_API_URL` switches the services that already have an API path to the
> real backend.

## Run it

```bash
npm install
npx expo start          # press i (iOS simulator), a (Android emulator) or scan with Expo Go
npx expo start --web    # browser preview
```

| Script | What it does |
|---|---|
| `npm run typecheck` | TypeScript (strict) |
| `npm run lint` | ESLint (`eslint-config-expo`, React Compiler rules) |
| `npm test` | Unit tests (Node's built-in runner, `tests/`) |
| `npm run doctor` | Expo dependency health check |
| `npm run deploy:pages` | Build the web app and publish **only the build** to GitHub Pages |

### Configuration

Copy `.env.example` to `.env`. Only PUBLIC values belong there, because anything
prefixed `EXPO_PUBLIC_` is bundled into the app. Leave `EXPO_PUBLIC_API_URL` empty
to use mock data.

### Builds (EAS)

`eas.json` has a `preview` profile (installable Android APK) and a `production`
profile. You need an Expo account:

```bash
npx eas-cli@latest build --profile preview --platform android
```

## Demo access

* **Log in → Demo access → Customer / Merchant** skips sign-up.
* Sign-up asks for an SMS code. The demo code is **123456**.
* Your session is kept in secure storage (Keychain / Keystore; `localStorage` on web).
  Orders, addresses and notifications are in memory until the backend exists.

## Folder structure

```
mobile/
├── app.json · eas.json · .env.example · eslint.config.js
├── assets/                     Original logo (trimmed @1x/@2x/@3x), kitchen photo, icons
├── scripts/deploy-pages.ps1    Web build → GitHub Pages
├── tests/                      Unit tests for pricing, validation, formatting, dates
└── src/
    ├── app/                    ROUTES ONLY (Expo Router: every file is a screen)
    │   ├── _layout.tsx            Fonts, session restore, theme, offline banner, ErrorBoundary
    │   ├── index.tsx              Redirect: welcome / customer / merchant / merchant-setup
    │   ├── (auth)/                welcome · register · verify (OTP) · login · forgot-password
    │   ├── merchant-setup.tsx     Merchant business details after sign-up
    │   ├── legal/                 terms · privacy (DRAFT text)
    │   ├── (signed-in)/           notifications · account/{profile, addresses,
    │   │                          address-edit, payment-methods, delete} · support/{index, chat}
    │   ├── customer/              Tabs: Home · Orders · Help · Account
    │   │   ├── home/              Dashboard → scanning → merchants → confirm → payment
    │   │   │                      → payment-status
    │   │   ├── orders/            list · [orderId] (live tracking) · cancel · rate
    │   │   └── help/              Help options · AI agent chat
    │   └── merchant/              Tabs: Home · Orders · Earnings · Account
    │       └── home/              Dashboard · stock (stock & prices) · decline
    ├── components/
    │   ├── ui/                    Design-system primitives (AppText, Button, TextField, Badge,
    │   │                          Card, OptionButton, ChoiceCard, Checkbox, Toggle, …)
    │   ├── layout/                Screen, PageHeader, BottomNav, SupportLink, OfflineBanner
    │   ├── brand/ · map/ · illustrations/
    │   ├── refill/                Refill flow pieces (RefillBuilder, MerchantCard, …)
    │   ├── order/                 OrderStatusBadge, OrderTimeline
    │   ├── merchant/              IncomingOrderCard (all order states)
    │   └── help/                  HelpOption
    ├── screens/                   Screens shared by several routes (Account, Help, Chat, Legal)
    ├── hooks/                     usePlaceOrder
    ├── store/                     zustand: session* · settings* · merchant* · refill · orders
    │                              · addresses · notifications   (* = persisted)
    ├── services/                  auth · merchant · payment · assistant · location (mock or API)
    │                              http (API client) · logger (crash-report seam) · errors
    ├── config/                    env · support contacts
    ├── content/                   legal.ts (DRAFT Terms & Privacy)
    ├── data/                      Placeholder data matching the Figma screens
    ├── theme/                     colors (light + dark) · typography · layout · ThemeProvider
    ├── types/                     Domain types shared with the future API layer
    └── utils/                     format · pricing · validation · dates · linking
```

## Figma → code map

| Figma frame | Route |
|---|---|
| Welcome to Gas Deck | `(auth)/welcome` |
| Create an Gas Deck account | `(auth)/register` |
| Customer dashboard | `customer/home/index` |
| Scanning · No results · Connection lost | `customer/home/scanning` (3 states) |
| Merchant selection · List view | `customer/home/merchants` (Map/List toggle) |
| Match confirmation | `customer/home/confirm` |
| Payment method · Online selected | `customer/home/payment` |
| Payment / Uncertain network outcome | `customer/home/payment-status` |
| Customer and merchant match | `customer/orders/[orderId]` (now live order tracking) |
| Merchant dashboard | `merchant/home/index` |

All other screens have no Figma design. They're built from the existing
recipes and need design review.

## Design tokens

* **Colours:** light values are the exact HEX values from "01 Color & Brand".
  **The dark palette is not in Figma.** It was derived role by role and needs design sign-off.
* **Type:** Plus Jakarta Sans 400–800. Three small sizes are raised for readability:
  navigation and eyebrow text 10 → 11 px, microcopy 11 → 12 px.
* **Geometry:** 24 px gutter, 54 px CTAs, 51 px inputs, 48 px options, corner radii
  13/14/16/18/24/32/99, and no shadows.

## Before launch: needs your input

* `src/config/support.ts`: the care-line number and email are **placeholders**.
* `src/content/legal.ts`: the Terms and Privacy text is a **draft** and needs a lawyer's
  review (NDPA 2023). The stores also need a public privacy-policy URL.
* Dark palette and every non-Figma screen need designer approval.
* Real map: needs a Google Maps API key plus merchant coordinates from the backend.
  The current map is illustrative only.
* Push notifications need FCM/APNs credentials and a backend. The in-app inbox works today.

## Backend contract notes

* `services/*` keep their signatures. Swap the mock bodies for `api()` calls (`services/http.ts`).
* Payments must be **idempotent per reference**. The app reuses the reference on retries,
  and an unknown outcome only allows "Check payment status", never paying again.
* The server is the source of truth for prices, totals, order status and verification.
* The AI chat calls `POST /support/chat` once the API URL is set. The model key stays server-side.
* Plug a crash reporter into `services/logger.ts`.

## Demo controls (remove in the backend phase)

Account → Demo controls:

* **Simulate connection lost:** merchant search fails, and the offline banner shows.
* **Simulate payment timeout:** an online payment shows "Payment status unknown".
* A **1 km** search radius returns no merchants.
* Orders move through placed → accepted (5 s) → on the way (15 s) → delivered (35 s) automatically.

## Security notes

* Passwords live only in component state. They're never stored, logged or persisted.
* Session tokens are stored in Keychain / Keystore (`expo-secure-store`).
* No card or bank data is collected in-app. Saved cards will be provider tokens.
* Sign-up requires explicit consent and phone OTP. Forgot-password never reveals whether
  an email is registered.
* Log out and account deletion clear every user-scoped store.
* Android `allowBackup` is disabled.

## Verification status

* Typecheck, lint and unit tests pass.
* Every flow was tested in the web build at phone size.
* **Not yet run on a physical iOS/Android device.** Expo Go on the test phone was out of date.
