# Gas Deck — Public Testing Setup

This document explains how the public testing build is intended to be prepared.
The repository currently contains **source only**; no published build is included yet.

## Planned public address

`https://gigup986-cloud.github.io/gas-deck-public/`

## For testers

1. Open the public URL in a modern mobile or desktop browser.
2. Allow location access when asked. Real GPS is preferred; if unavailable, choose a
   saved address or search for one (manual locations are labelled as such).
3. Choose a gas size and search radius, then review verified merchants near you.
4. Register with **your own email address**. Email OTP verification requires the
   hosted backend; no shared or demo account should be used.

Nothing in this release charges a card or places a real dispatch order.

## For maintainers — preparing a public build

1. Install dependencies inside `Ezekiel-Original-Expo/`:
   `npm install`
2. Set `EXPO_PUBLIC_API_URL` to the **public HTTPS** backend URL in the build
   environment. Never bake a localhost URL into a public build.
3. Confirm the Expo web base path is `/gas-deck-public`.
4. Export the web build, add `404.html` (copy of `index.html`) and `.nojekyll`,
   then scan the generated assets for secrets and localhost references.
5. Only after review should the generated export be added to a separate publication
   step. It is intentionally absent from this staging commit.

## Required public configuration (not yet configured)

- Public HTTPS API URL (hosting not yet created).
- CORS allowlist for `https://gigup986-cloud.github.io`.
- Map credentials, if MapTiler is used: `MAPTILER_API_KEY` (server-side) and a
  restricted public map key. Both are **NOT CONFIGURED**; the OSM preview remains.
- MapTiler account/subscription: not created. No purchase is authorised by this repo.

## Privacy

Do not add `.env` files, API keys, tokens, database URLs, certificates, customer
data or backups to this repository. The strict root `.gitignore` is a guardrail,
but every staged file is reviewed manually before a commit.
