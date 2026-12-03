'use client';

import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

// The `data-theme-choice` attribute is set before the first paint, so CSS shows the icon of the stored theme without a flash.
const themes = [
  { value: 'system', label: 'System', Icon: MonitorIcon, shown: 'contents choice-light:hidden choice-dark:hidden' },
  { value: 'light', label: 'Light', Icon: SunIcon, shown: 'hidden choice-light:contents' },
  { value: 'dark', label: 'Dark', Icon: MoonIcon, shown: 'hidden choice-dark:contents' },
] as const;

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  const index = Math.max(
    themes.findIndex(({ value }) => value === theme),
    0,
  );

  return (
    <Button variant="ghost" size="icon-sm" onClick={() => setTheme(themes[(index + 1) % themes.length].value)}>
      {themes.map(({ value, label, Icon, shown }, position) => (
        <span key={value} className={shown}>
          <Icon aria-hidden className="size-[15px]" />
          <span className="sr-only">
            Theme: {label}. Switch to {themes[(position + 1) % themes.length].label}.
          </span>
        </span>
      ))}
    </Button>
  );
}
