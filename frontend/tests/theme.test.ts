import { afterEach, describe, expect, test } from 'vitest';
import { getTheme, initTheme, setTheme } from '../src/lib/theme';

function resetThemeState() {
  localStorage.removeItem('theme');
  document.documentElement.removeAttribute('data-theme');
}

describe('theme', () => {
  afterEach(resetThemeState);

  test('defaults to light when nothing is stored', () => {
    resetThemeState();
    const theme = initTheme();
    expect(theme).toBe('light');
    expect(getTheme()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  test('reads the saved theme from localStorage', () => {
    resetThemeState();
    localStorage.setItem('theme', 'dark');
    const theme = initTheme();
    expect(theme).toBe('dark');
    expect(getTheme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  test('ignores unexpected stored values', () => {
    resetThemeState();
    localStorage.setItem('theme', 'neon');
    expect(initTheme()).toBe('light');
    expect(getTheme()).toBe('light');
  });

  test('setTheme writes localStorage, applies it to <html> and updates getTheme', () => {
    resetThemeState();
    initTheme();

    setTheme('dark');
    expect(getTheme()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    setTheme('light');
    expect(getTheme()).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  test('setting the same theme is a no-op', () => {
    resetThemeState();
    initTheme();
    setTheme('dark');
    setTheme('dark');
    expect(getTheme()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
