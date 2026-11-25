/**
 * Authentication — MOCK implementation.
 *
 * Contract for the backend phase (keep signatures):
 *  register → sends an SMS OTP and returns a verificationId
 *  verifyOtp → returns { token, user }
 *  login → returns { token, user }
 *  requestPasswordReset → always resolves (never reveal whether an email exists)
 *  deleteAccount → permanently deletes the account server-side
 *
 * Demo OTP code: 123456.
 */
import { ENV } from '@/config/env';
import { demoCustomer } from '@/data/mockData';
import type { UserProfile, UserRole } from '@/types/domain';
import { makeId } from '@/utils/dates';
import { normaliseNigerianPhone } from '@/utils/validation';

import { ApiError, api } from './http';

export const DEMO_OTP = '123456';
export const OTP_LENGTH = 6;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type VerificationChannel = 'EMAIL' | 'SMS';

export type RegisterInput = {
  fullName: string;
  /** 10-digit national number, e.g. 8012345678. */
  phone: string;
  email: string;
  password: string;
  role: UserRole;
  consentAt: string;
  /** Email is the default; SMS remains an explicit alternative. */
  channel?: VerificationChannel;
};

export type Session = { token: string; user: UserProfile };

type BackendUser = {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  role: string;
};

function toE164Nigeria(phone: string): string {
  const national = normaliseNigerianPhone(phone);
  if (national) return `+234${national}`;
  const digits = phone.replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? digits : `+234${digits.replace(/^0/, '')}`;
}

function mapBackendUser(raw: BackendUser): UserProfile {
  const role: UserRole = raw.role?.toUpperCase() === 'MERCHANT' ? 'merchant' : 'customer';
  const phone = normaliseNigerianPhone(raw.phoneNumber) ?? raw.phoneNumber;
  return {
    id: raw.id,
    fullName: raw.fullName,
    phone,
    email: raw.email,
    role,
  };
}

function rethrowAuthError(err: unknown, fallback: string): never {
  if (err instanceof AuthError) throw err;
  if (err instanceof ApiError) throw new AuthError(err.message || fallback);
  throw new AuthError(fallback);
}

/** Pending registrations awaiting OTP, keyed by verificationId (memory only in mock mode). */
const pending = new Map<string, Omit<RegisterInput, 'password'>>();

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export async function register(
  input: RegisterInput,
): Promise<{ verificationId: string; channel: VerificationChannel; destination: string }> {
  const channel = input.channel ?? 'EMAIL';
  if (!ENV.useMocks) {
    try {
      return await api<{ verificationId: string; channel: VerificationChannel; destination: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: input.fullName.trim(),
          verificationChannel: channel,
          phoneNumber: toE164Nigeria(input.phone),
          email: input.email.trim().toLowerCase(),
          password: input.password,
          role: input.role === 'merchant' ? 'MERCHANT' : 'CUSTOMER',
          consentAt: input.consentAt,
        },
      });
    } catch (err) {
      rethrowAuthError(err, 'We couldn’t create your account. Check your connection and try again.');
    }
  }

  await wait(900);
  const verificationId = makeId('ver');
  // The password is sent to the server once and never kept client-side.
  const { password: _password, ...rest } = input;
  pending.set(verificationId, rest);
  return {
    verificationId,
    channel,
    destination: channel === 'EMAIL' ? input.email.trim().toLowerCase() : input.phone,
  };
}

export async function resendOtp(verificationId: string): Promise<void> {
  if (!ENV.useMocks) {
    try {
      await api('/api/auth/resend-otp', { method: 'POST', body: { verificationId } });
      return;
    } catch (err) {
      rethrowAuthError(err, 'Couldn’t resend the code.');
    }
  }

  await wait(700);
  if (!pending.has(verificationId)) throw new AuthError('This code has expired. Please register again.');
}

export async function verifyOtp(verificationId: string, code: string): Promise<Session> {
  if (!ENV.useMocks) {
    try {
      const res = await api<{ token: string; user: BackendUser }>('/api/auth/verify-otp', {
        method: 'POST',
        body: { verificationId, code },
      });
      return { token: res.token, user: mapBackendUser(res.user) };
    } catch (err) {
      rethrowAuthError(err, 'That code is incorrect or expired.');
    }
  }

  await wait(900);
  const reg = pending.get(verificationId);
  if (!reg) throw new AuthError('This code has expired. Please register again.');
  if (code !== DEMO_OTP) throw new AuthError('That code is incorrect. Check the SMS and try again.');
  pending.delete(verificationId);
  return {
    token: makeId('tok'),
    user: { id: makeId(reg.role), fullName: reg.fullName.trim(), phone: reg.phone, email: reg.email.trim().toLowerCase(), role: reg.role },
  };
}

export async function login(email: string, password: string, role: UserRole = 'customer'): Promise<Session> {
  if (!ENV.useMocks) {
    if (!email || !password) throw new AuthError('Enter your email and password.');
    try {
      const res = await api<{ token: string; user: BackendUser }>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });
      return { token: res.token, user: mapBackendUser(res.user) };
    } catch (err) {
      rethrowAuthError(err, 'Incorrect email or password.');
    }
  }

  await wait(900);
  if (!email || !password) throw new AuthError('Enter your email and password.');
  // Mock: any well-formed credentials sign in to the demo account for the role.
  const user: UserProfile =
    role === 'customer'
      ? { ...demoCustomer, email: email.trim().toLowerCase() }
      : { id: 'mer_demo_001', fullName: 'Son And Father Oil & Gas', phone: '8000000000', email: email.trim().toLowerCase(), role: 'merchant' };
  return { token: makeId('tok'), user };
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!ENV.useMocks) {
    await api('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim().toLowerCase() },
    });
    return;
  }

  await wait(900);
}

export async function updateProfileRemote(patch: { fullName?: string; phone?: string }): Promise<UserProfile> {
  const res = await api<{ user: BackendUser }>('/api/auth/me', {
    method: 'PATCH',
    body: {
      ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
      ...(patch.phone !== undefined ? { phoneNumber: toE164Nigeria(patch.phone) } : {}),
    },
  });
  return mapBackendUser(res.user);
}

export async function deleteAccount(_token: string): Promise<void> {
  if (!ENV.useMocks) {
    await api('/api/auth/me', { method: 'DELETE' });
    return;
  }

  await wait(1200);
}
