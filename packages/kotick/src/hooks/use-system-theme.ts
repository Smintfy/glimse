import { useSyncExternalStore } from 'react';
import type { Theme } from '../utils/theme';

const DARK = '(prefers-color-scheme: dark)';

/** The light or dark theme of the operating system. Dark also where the page has no matchMedia. */
export function useSystemTheme(): Exclude<Theme, 'system'> {
  return useSyncExternalStore(subscribe, readSystemTheme);
}

function readSystemTheme(): Exclude<Theme, 'system'> {
  return window.matchMedia?.(DARK).matches === false ? 'light' : 'dark';
}

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(DARK);
  query?.addEventListener('change', onChange);

  return () => query?.removeEventListener('change', onChange);
}
