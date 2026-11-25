# Gas Deck — Public Testing Release (Frontend)

Gas Deck is a nationwide Nigerian LPG cooking-gas ordering platform. This repository
contains the **curated frontend source** for public testing of the customer app.

> **Status: staging review.** Nothing here is deployed yet. The public GitHub Pages
> URL is planned as `https://gigup986-cloud.github.io/gas-deck-public/`.

## What is included

- `Ezekiel-Original-Expo/` — the authoritative Expo / React Native (Expo Router,
  TypeScript) customer and merchant frontend.
- `.env.example` — public environment template (placeholders only).
- `PUBLIC-SETUP.md` — public testing setup instructions.
- This sanitised README and the strict root `.gitignore`.

## What is deliberately NOT included

- Backend source, database schema, migrations, seed scripts or operational tooling.
- The generated web export (it still needs a rebuild with a public HTTPS API URL).
- Runtime `.env` files, credentials, API keys, tokens, certificates or secrets.
- Database dumps, customer data, private backups or handover documentation.
- Local development previews and obsolete prototypes.

## Running locally

```bash
cd Ezekiel-Original-Expo
npm install
npx expo start --web
```

Checks:

```bash
npm run typecheck
npm run lint
npm test
```

## Configuration

Copy `Ezekiel-Original-Expo/.env.example` to `.env` inside that folder. Only
`EXPO_PUBLIC_*` variables are used by the app and they are bundled into the web
build — **never put secrets there**.

- Leave `EXPO_PUBLIC_API_URL` empty for demo/mock mode.
- Set it to a **public HTTPS API URL** for real registration, OTP and discovery.
  Localhost values are for local development only and are never part of a public build.

## Testing notes

- Discovery uses genuine device/browser GPS (WGS84) with a manual-address fallback.
  Merchant results come only from verified, approved, non-seed records.
- The current merchant dataset is concentrated around Port Harcourt, so zero results
  in other states is a truthful outcome, not a fault.
- No real payments or dispatches are performed in this release.
- SMS is not active; email OTP requires the separately hosted backend.

Map tiles currently use the OpenStreetMap preview. MapTiler credentials are
**NOT CONFIGURED**, so live MapTiler geocoding and map tiles are not yet verified.

See `PUBLIC-SETUP.md` for tester-facing setup details.
