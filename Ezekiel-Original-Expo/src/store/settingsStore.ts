/**
 * App-level preferences (persisted) and demo switches (not persisted).
 *
 * `simulate*` flags exist only so reviewers can reach the designed error
 * states (Connection lost, Payment status unknown) without a backend. They are
 * read by the mock services in `src/services` and must be removed when the
 * real API is wired in.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { PaymentMethod } from '@/types/domain';

import { secureStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';

type SettingsState = {
  themePreference: ThemePreference;
  /** Payment option pre-selected at checkout. */
  preferredPayment: PaymentMethod;
  orderUpdates: boolean;
  simulateOffline: boolean;
  simulatePaymentTimeout: boolean;
  setThemePreference: (pref: ThemePreference) => void;
  setPreferredPayment: (method: PaymentMethod) => void;
  setOrderUpdates: (value: boolean) => void;
  setSimulateOffline: (value: boolean) => void;
  setSimulatePaymentTimeout: (value: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      preferredPayment: 'delivery',
      orderUpdates: true,
      simulateOffline: false,
      simulatePaymentTimeout: false,
      setThemePreference: (themePreference) => set({ themePreference }),
      setPreferredPayment: (preferredPayment) => set({ preferredPayment }),
      setOrderUpdates: (orderUpdates) => set({ orderUpdates }),
      setSimulateOffline: (simulateOffline) => set({ simulateOffline }),
      setSimulatePaymentTimeout: (simulatePaymentTimeout) => set({ simulatePaymentTimeout }),
    }),
    {
      name: 'gasdeck.settings',
      storage: secureStorage,
      // Demo switches intentionally reset on every launch.
      partialize: (s) => ({ themePreference: s.themePreference, preferredPayment: s.preferredPayment, orderUpdates: s.orderUpdates }),
    },
  ),
);
