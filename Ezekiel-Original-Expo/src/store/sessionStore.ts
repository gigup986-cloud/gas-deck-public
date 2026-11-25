/**
 * Signed-in session, persisted in secure storage (Keychain / Keystore) so the
 * user stays signed in across app restarts.
 *
 * Security: passwords are never stored here or anywhere in app state.
 * The token is mirrored into the API client via `setAuthToken`.
 */
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { demoCustomer } from '@/data/mockData';
import type { Session } from '@/services/authService';
import { setAuthToken } from '@/services/http';
import type { UserProfile, UserRole } from '@/types/domain';
import { makeId } from '@/utils/dates';

import { secureStorage } from './storage';

type ProfilePatch = Partial<Pick<UserProfile, 'fullName' | 'phone' | 'email'>>;

type SessionState = {
  token: string | null;
  user: UserProfile | null;
  setSession: (session: Session) => void;
  updateProfile: (patch: ProfilePatch) => void;
  /** Demo sign-in used by the "Demo access" buttons until auth exists. */
  signInDemo: (role: UserRole) => void;
  signOut: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setSession: ({ token, user }) => {
        setAuthToken(token);
        set({ token, user });
      },
      updateProfile: (patch) => {
        const user = get().user;
        if (user) set({ user: { ...user, ...patch } });
      },
      signInDemo: (role) => {
        const token = makeId('demo');
        setAuthToken(token);
        set({
          token,
          user:
            role === 'customer'
              ? demoCustomer
              : { id: 'mer_demo_001', fullName: 'Son And Father Oil & Gas', phone: '8000000000', email: 'merchant@example.com', role: 'merchant' },
        });
      },
      signOut: () => {
        setAuthToken(null);
        set({ token: null, user: null });
      },
    }),
    {
      name: 'gasdeck.session',
      storage: secureStorage,
      partialize: (s) => ({ token: s.token, user: s.user }),
      // Runs during store creation on web (sync storage), so only touch `state` here.
      onRehydrateStorage: () => (state) => {
        setAuthToken(state?.token ?? null);
      },
    },
  ),
);

/** True once the saved session has been read from secure storage. */
export function useSessionHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSessionStore.persist.onFinishHydration(onChange),
    () => useSessionStore.persist.hasHydrated(),
    () => false,
  );
}
