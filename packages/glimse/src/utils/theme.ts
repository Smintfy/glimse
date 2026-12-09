export const THEMES = ['system', 'light', 'dark'] as const;

/** The theme of the toolbar and the panel. `system` follows the light or dark theme of the operating system. */
export type Theme = (typeof THEMES)[number];

export function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value);
}
