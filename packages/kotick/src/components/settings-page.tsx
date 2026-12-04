import { Fragment } from 'react';
import type { Position } from '../types';
import { dockOf, isSlot, POSITIONS, type Dock, type Placement } from '../utils/position';
import { isApple } from '../utils/shortcut';
import { THEMES, type Theme } from '../utils/theme';
import { ChevronIcon, ForwardIcon } from './icons';
import { Scroller } from './kit';

const POSITION_LABELS: Record<Position, string> = {
  'top-left': 'Top left',
  'top-center': 'Top center',
  'top-right': 'Top right',
  'center-left': 'Center left',
  'center-right': 'Center right',
  'bottom-left': 'Bottom left',
  'bottom-center': 'Bottom center',
  'bottom-right': 'Bottom right',
};

interface Choice<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

const DOCK_CHOICES: readonly Choice<Dock>[] = [
  { value: 'snap', label: 'Snap' },
  { value: 'free', label: 'Free' },
];

const SLOT_CHOICES: readonly Choice<Position>[] = POSITIONS.map((value) => ({ value, label: POSITION_LABELS[value] }));

/** A free toolbar is at no slot. The Position select shows that state, and the user cannot select it. */
const CUSTOM_CHOICE: Choice<'custom'> = { value: 'custom', label: 'Custom', disabled: true };

const THEME_LABELS: Record<Theme, string> = { system: 'System', light: 'Light', dark: 'Dark' };

const THEME_CHOICES: readonly Choice<Theme>[] = THEMES.map((value) => ({ value, label: THEME_LABELS[value] }));

interface ShortcutRow {
  /** The place where the keys work. */
  where: string;
  keys: string[];
  action: string;
}

/** A function, so the module reads the platform in the browser, not when a server imports it. */
function shortcutRows(shortcutLabel: string | undefined): ShortcutRow[] {
  const ends = isApple() ? ['⌘↑', '⌘↓'] : ['Home', 'End'];

  const rows: ShortcutRow[] = [
    { where: 'Machine list', keys: ['↑', '↓'], action: 'Previous or next row' },
    { where: 'Machine list', keys: ends, action: 'First or last row' },
    { where: 'Machine page', keys: ['↑', '↓'], action: 'Previous or next state' },
    { where: 'Machine page', keys: ends, action: 'First or last state' },
    { where: 'Machine page', keys: ['Enter'], action: 'Preview or release the state' },
    { where: 'Machine page', keys: ['[', ']'], action: 'Previous or next machine' },
    { where: 'Toolbar and panel', keys: ['Esc'], action: 'Release all previews' },
  ];

  if (shortcutLabel === undefined) return rows;

  return [{ where: 'Anywhere', keys: [shortcutLabel], action: 'Open or close the toolbar' }, ...rows];
}

interface SettingsPageProps {
  placement: Placement;
  /** The user selects a slot, which is Snap dock. A drag of the toolbar changes the same setting. */
  onPosition(position: Position): void;
  /** The user selects a dock. The toolbar stays where it is on the screen, or goes to the nearest slot. */
  onDock(dock: Dock): void;
  theme: Theme;
  onTheme(theme: Theme): void;
  onShortcuts(): void;
}

/** The dock, the position and the theme of the toolbar and the panel, and a row that opens the keyboard shortcuts. */
export function SettingsPage({ placement, onPosition, onDock, theme, onTheme, onShortcuts }: SettingsPageProps) {
  const position = isSlot(placement) ? placement : 'custom';

  return (
    <div className="page">
      <Scroller>
        <div className="settings settings-menu">
          <SelectRow label="Dock" value={dockOf(placement)} choices={DOCK_CHOICES} onSelect={onDock} />
          <SelectRow
            label="Position"
            value={position}
            choices={position === 'custom' ? [CUSTOM_CHOICE, ...SLOT_CHOICES] : SLOT_CHOICES}
            onSelect={(next) => {
              if (next !== 'custom') onPosition(next);
            }}
          />
          <SelectRow label="Theme" value={theme} choices={THEME_CHOICES} onSelect={onTheme} />
          <hr className="separator" />
          <button type="button" className="row" data-part="shortcuts" onClick={onShortcuts}>
            Keyboard shortcuts
            <ForwardIcon />
          </button>
        </div>
      </Scroller>
    </div>
  );
}

interface SelectRowProps<T extends string> {
  label: string;
  value: T;
  choices: readonly Choice<T>[];
  onSelect(value: T): void;
}

/** A setting with a native select over the label of its value. */
function SelectRow<T extends string>({ label, value, choices, onSelect }: SelectRowProps<T>) {
  return (
    <div className="setting">
      <span>{label}</span>
      <span className="picker">
        {choices.find((choice) => choice.value === value)?.label}
        <ChevronIcon />
        <select
          aria-label={label}
          value={value}
          onChange={(event) => {
            const next = choices.find((choice) => choice.value === event.target.value);

            if (next) onSelect(next.value);
          }}
        >
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value} disabled={choice.disabled}>
              {choice.label}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

/** The keyboard shortcuts, in groups by the place where they work. */
export function ShortcutsPage({ shortcutLabel }: { shortcutLabel: string | undefined }) {
  const rows = shortcutRows(shortcutLabel);

  return (
    <div className="page">
      <Scroller>
        <ul className="settings" aria-label="Shortcuts">
          {rows.map(({ where, keys, action }, index) => (
            <Fragment key={`${where} ${action}`}>
              {rows[index - 1]?.where !== where && (
                <li className="settings-group" data-part="group">
                  {where}
                </li>
              )}
              <li className="setting" data-part="shortcut">
                <span>{action}</span>
                <span className="keys">
                  {keys.map((key) => (
                    <kbd key={key} className="keycap">
                      {key}
                    </kbd>
                  ))}
                </span>
              </li>
            </Fragment>
          ))}
        </ul>
      </Scroller>
    </div>
  );
}
