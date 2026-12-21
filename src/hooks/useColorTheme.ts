import { useEffect, useState } from 'react';

export const COLOR_THEMES = [
  { id: 'blue', label: 'Blue' },
  { id: 'red', label: 'Red' },
  { id: 'green', label: 'Green' },
  { id: 'violet', label: 'Violet' },
  { id: 'orange', label: 'Orange' },
] as const;

export type ColorTheme = (typeof COLOR_THEMES)[number]['id'];
const STORAGE_KEY = 'bp_color_theme';

function readTheme(): ColorTheme {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return COLOR_THEMES.find((theme) => theme.id === saved)?.id ?? 'blue';
  } catch {
    return 'blue';
  }
}

export function useColorTheme() {
  const [theme, setTheme] = useState<ColorTheme>(readTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bp-bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still applies for this session.
    }
  }, [theme]);
  return { theme, setTheme };
}
