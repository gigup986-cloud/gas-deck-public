/**
 * Supplies the active colour palette to the tree.
 *
 * The scheme follows the user's preference from the settings store:
 * "system" tracks the OS setting, "light"/"dark" force a palette.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/store/settingsStore';

import { darkColors, lightColors, type ColorTokens } from './colors';

export type ColorScheme = 'light' | 'dark';

type ThemeValue = {
  scheme: ColorScheme;
  colors: ColorTokens;
};

const ThemeContext = createContext<ThemeValue>({ scheme: 'light', colors: lightColors });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const preference = useSettingsStore((s) => s.themePreference);

  const scheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<ThemeValue>(
    () => ({ scheme, colors: scheme === 'dark' ? darkColors : lightColors }),
    [scheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Access the active palette and scheme. */
export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
