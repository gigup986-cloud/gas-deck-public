/**
 * Error reporting seam. Today it logs in development only; plug a crash
 * reporter (e.g. Sentry: `Sentry.captureException`) in here so the rest of
 * the app never imports a vendor SDK directly.
 *
 * Never pass passwords, tokens, card data or full phone numbers in `context`.
 */
export function captureException(error: unknown, context?: Record<string, string | number | boolean>) {
  if (__DEV__) {
    console.warn('[captureException]', error, context ?? '');
  }
}
