/* Accountable theme infrastructure.
 *
 * Theme is stored in localStorage under the `theme` key (`light` | `dark`),
 * applied as `data-theme="light"|"dark"` on `<html>`, and can be changed at
 * runtime with `setTheme`. Light mode is the default.
 *
 * Components that need to react to live theme changes (e.g. recharts colors
 * that CSS variables cannot reach) use `useTheme` / `subscribe`.
 */

import React from 'react';

const THEME_KEY = 'theme';

export type Theme = 'light' | 'dark';

let currentTheme: Theme = 'light';
const listeners = new Set<(theme: Theme) => void>();

function emit(theme: Theme) {
  listeners.forEach((fn) => fn(theme));
}

/** Read the theme persisted in localStorage, defaulting to `light`. */
export function getSavedTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // localStorage unavailable (e.g. private mode): fall back to light.
  }
  return 'light';
}

/** Initialize theme from localStorage and apply it to `<html>`. Returns the theme. */
export function initTheme(): Theme {
  const theme = getSavedTheme();
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  return theme;
}

/** Current theme in memory. */
export function getTheme(): Theme {
  return currentTheme;
}

/** Persist the theme, apply it to `<html>`, and notify subscribers. */
export function setTheme(theme: Theme): void {
  if (theme === currentTheme) return;
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // localStorage unavailable: keep the in-memory theme only.
  }
  emit(theme);
}

/** Subscribe to theme changes. Returns an unsubscribe function. */
export function subscribe(fn: (theme: Theme) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Reactive hook: current theme, re-rendering on every toggle. */
export function useTheme(): Theme {
  const [theme, setTheme] = React.useState<Theme>(getTheme());
  React.useEffect(() => {
    const unsubscribe = subscribe(setTheme);
    return unsubscribe;
  }, []);
  return theme;
}
