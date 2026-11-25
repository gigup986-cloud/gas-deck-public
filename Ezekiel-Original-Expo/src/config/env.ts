/**
 * Runtime configuration. Values come from EXPO_PUBLIC_* variables (see
 * `.env.example`), which Expo inlines at build time.
 *
 * Only put PUBLIC values here — anything with an EXPO_PUBLIC_ prefix ends up
 * inside the app bundle. Secrets (AI keys, payment secret keys) belong on the
 * server.
 */
const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();
const isSameOrigin = rawApiUrl === '/' || rawApiUrl === 'same-origin';
const apiUrl = isSameOrigin ? '' : rawApiUrl.replace(/\/+$/, '');

export const ENV = {
  /** Base URL of the Gas Deck API, e.g. https://api.gasdeck.ng or '/' for same-origin web. Empty = mock mode. */
  apiUrl,
  /** True only when no API URL or same-origin mode is configured. */
  useMocks: !isSameOrigin && apiUrl.length === 0,
  /** Request timeout for API calls, in ms. */
  requestTimeoutMs: Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 15000),
} as const;

export function isDemoSessionToken(token: string | null | undefined): boolean {
  return !token || token.startsWith('demo_') || token.startsWith('demo');
}
