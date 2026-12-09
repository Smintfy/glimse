'use client';

import { useTheme } from 'next-themes';
import { SWAP_ICON } from '@/components/icon-swap';
import { MonitorIcon, MoonIcon, SunIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';

// The `data-theme-choice` attribute is set before the first paint, so CSS shows the icon of the stored theme without a flash.
// The icons swap like an `IconSwap`, with the hidden state written for each choice.
const themes = [
  {
    value: 'system',
    label: 'System',
    Icon: MonitorIcon,
    icon: 'choice-light:scale-25 choice-light:opacity-0 choice-light:blur-xs choice-dark:scale-25 choice-dark:opacity-0 choice-dark:blur-xs',
    shown: 'contents choice-light:hidden choice-dark:hidden',
  },
  {
    value: 'light',
    label: 'Light',
    Icon: SunIcon,
    icon: 'not-choice-light:scale-25 not-choice-light:opacity-0 not-choice-light:blur-xs',
    shown: 'hidden choice-light:contents',
  },
  {
    value: 'dark',
    label: 'Dark',
    Icon: MoonIcon,
    icon: 'not-choice-dark:scale-25 not-choice-dark:opacity-0 not-choice-dark:blur-xs',
    shown: 'hidden choice-dark:contents',
  },
] as const;

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  const index = Math.max(
    themes.findIndex(({ value }) => value === theme),
    0,
  );

  return (
    <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onClick={() => setTheme(themes[(index + 1) % themes.length].value)}>
      <span className="grid place-items-center">
        {themes.map(({ value, Icon, icon }) => (
          <span key={value} aria-hidden className={`${SWAP_ICON} ${icon}`}>
            <Icon className="size-4" />
          </span>
        ))}
      </span>
      {themes.map(({ value, label, shown }, position) => (
        <span key={value} className={shown}>
          <span className="sr-only">
            Theme: {label}. Switch to {themes[(position + 1) % themes.length].label}.
          </span>
        </span>
      ))}
    </Button>
  );
}
