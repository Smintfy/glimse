import { useSyncExternalStore } from 'react';
import type { Theme } from '../utils/theme';

const DARK = '(prefers-color-scheme: dark)';

/**
 * The light or dark theme of the operating system.
 * A page can have no matchMedia, or one with only a part of the browser API, such as the test setup of an app.
 * The theme is dark where the page gives no list, and it stays as it was read where the list has no addEventListener.
 */
export function useSystemTheme(): Exclude<Theme, 'system'> {
  return useSyncExternalStore(subscribe, readSystemTheme);
}

function readSystemTheme(): Exclude<Theme, 'system'> {
  return window.matchMedia?.(DARK)?.matches === false ? 'light' : 'dark';
}

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia?.(DARK);
  query?.addEventListener?.('change', onChange);

  return () => query?.removeEventListener?.('change', onChange);
}
