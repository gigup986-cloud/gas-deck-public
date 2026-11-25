/**
 * Minimal JSON API client for the backend phase.
 *
 * - Adds the bearer token from secure session storage.
 * - Times out slow requests (Nigeria's mobile networks can stall).
 * - Maps failures to typed errors the UI already understands
 *   (NetworkError → "Connection lost" states; ApiError → messages).
 */
import { ENV } from '@/config/env';

import { NetworkError } from './errors';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let authToken: string | null = null;

/** Called by the session store whenever the token changes. */
export function setAuthToken(token: string | null) {
  authToken = token;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Required for payment creation so retries can't double-charge. */
  idempotencyKey?: string;
};

export async function api<T>(path: string, { method = 'GET', body, idempotencyKey }: RequestOptions = {}): Promise<T> {
  if (ENV.useMocks) throw new Error('API URL not configured (EXPO_PUBLIC_API_URL).');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ENV.requestTimeoutMs);

  let res: Response;
  try {
    res = await fetch(`${ENV.apiUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const errObj = data as { message?: string; code?: string; error?: string } | null;
    const message = errObj?.message ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, message, errObj?.code ?? errObj?.error);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
