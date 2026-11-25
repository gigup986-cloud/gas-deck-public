/**
 * Persistence adapters for zustand's `persist` middleware.
 *
 * - secureStorage: iOS Keychain / Android Keystore via expo-secure-store.
 *   Used for the session (auth token + profile).
 * - On web (the GitHub Pages preview) SecureStore doesn't exist, so we fall
 *   back to localStorage. Acceptable for the demo; a production web app
 *   should use httpOnly cookies instead of storing tokens in JS.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

const webStorage: StateStorage = {
  getItem: (name) => {
    try {
      return globalThis.localStorage?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      globalThis.localStorage?.setItem(name, value);
    } catch {
      /* storage full or blocked — persistence is best-effort on web */
    }
  },
  removeItem: (name) => {
    try {
      globalThis.localStorage?.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

const nativeSecureStorage: StateStorage = {
  getItem: (name) => SecureStore.getItemAsync(name),
  setItem: (name, value) => SecureStore.setItemAsync(name, value),
  removeItem: (name) => SecureStore.deleteItemAsync(name),
};

/** Keychain/Keystore on device, localStorage on web. Keys: [A-Za-z0-9._-] only. */
export const secureStorage = createJSONStorage(() => (Platform.OS === 'web' ? webStorage : nativeSecureStorage));
