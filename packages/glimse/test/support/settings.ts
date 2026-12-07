import type { Json } from './json';

export const SETTINGS_KEY = 'glimse:ui';

export function stored(): Json {
  const raw = localStorage.getItem(SETTINGS_KEY);

  return raw === null ? null : JSON.parse(raw);
}
