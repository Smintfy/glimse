import { Fragment } from 'react';
import type { Position } from '../types';
import { PICK_PLACES } from '../utils/beside';
import type { PickPlace } from '../utils/beside';
import { dockOf, DOCKS, isSlot, POSITIONS } from '../utils/position';
import type { Dock, Placement } from '../utils/position';
import { isApple } from '../utils/shortcut';
import { THEMES } from '../utils/theme';
import type { Theme } from '../utils/theme';
import { ChevronIcon, ForwardIcon } from './icons';
import { ChoiceSelect, Scroller } from './kit';
import type { Choice } from './kit';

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

const DOCK_LABELS: Record<Dock, string> = { snap: 'Snap', free: 'Free' };

const DOCK_CHOICES: ReadonlyArray<Choice<Dock>> = DOCKS.map((value) => ({ value, label: DOCK_LABELS[value] }));

const SLOT_CHOICES: ReadonlyArray<Choice<Position>> = POSITIONS.map((value) => ({ value, label: POSITION_LABELS[value] }));

/** A free toolbar is at no slot. The Position select shows that state, and the user cannot select it. */
const CUSTOM_CHOICE: Choice<'custom'> = { value: 'custom', label: 'Custom', disabled: true };

const PICK_LABELS: Record<PickPlace, string> = { beside: 'Beside', toolbar: 'Toolbar' };

const PICK_CHOICES: ReadonlyArray<Choice<PickPlace>> = PICK_PLACES.map((value) => ({ value, label: PICK_LABELS[value] }));

const THEME_LABELS: Record<Theme, string> = { system: 'System', light: 'Light', dark: 'Dark' };

const THEME_CHOICES: ReadonlyArray<Choice<Theme>> = THEMES.map((value) => ({ value, label: THEME_LABELS[value] }));

interface ShortcutRow {
  /** The place where the keys work. */
  where: string;
  keys: Array<string>;
  action: string;
}

/** A function, so the module reads the platform in the browser, not when a server imports it. */
function shortcutRows(shortcutLabel: string | undefined): Array<ShortcutRow> {
  const ends = isApple() ? ['⌘↑', '⌘↓'] : ['Home', 'End'];

  const rows: Array<ShortcutRow> = [
    { where: 'Machine list', keys: ['↑', '↓'], action: 'Previous or next row' },
    { where: 'Machine list', keys: ends, action: 'First or last row' },
    { where: 'Machine page', keys: ['↑', '↓'], action: 'Previous or next state' },
    { where: 'Machine page', keys: ends, action: 'First or last state' },
    { where: 'Machine page', keys: ['Enter'], action: 'Preview, release, collapse or expand the state' },
    { where: 'Machine page', keys: ['←', '→'], action: 'Collapse or expand the state' },
    { where: 'Machine page', keys: ['[', ']'], action: 'Previous or next machine' },
    { where: 'During a pick, outside the panel', keys: ['↑', '↓'], action: 'Previous or next component' },
    { where: 'During a pick, outside the panel', keys: ['Enter'], action: 'Open the machine of the frame' },
    { where: 'Toolbar and panel', keys: ['Esc'], action: 'Close the tooltip, or release all previews' },
  ];

  if (shortcutLabel === undefined) {
    return rows;
  }

  return [{ where: 'Anywhere', keys: [shortcutLabel], action: 'Open or close the toolbar' }, ...rows];
}

interface SettingsPageProps {
  placement: Placement;
  /** The user selects a slot, which is Snap dock. A drag of the toolbar changes the same setting. */
  onPosition: (position: Position) => void;
  /** The user selects a dock. The toolbar stays where it is on the screen, or goes to the nearest slot. */
  onDock: (dock: Dock) => void;
  pick: PickPlace;
  onPick: (pick: PickPlace) => void;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onShortcuts: () => void;
}

/**
 * The dock, the position and the theme of the toolbar and the panel, the place where a pick opens the panel, and a row
 * that opens the keyboard shortcuts.
 */
export function SettingsPage({ placement, onPosition, onDock, pick, onPick, theme, onTheme, onShortcuts }: SettingsPageProps) {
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
              if (next !== 'custom') {
                onPosition(next);
              }
            }}
          />
          <SelectRow label="Pick opens" value={pick} choices={PICK_CHOICES} onSelect={onPick} />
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
  choices: ReadonlyArray<Choice<T>>;
  onSelect: (value: T) => void;
}

/** A setting with a native select over the label of its value. */
function SelectRow<T extends string>({ label, value, choices, onSelect }: SelectRowProps<T>) {
  return (
    <div className="setting">
      <span>{label}</span>
      <span className="picker">
        {choices.find((choice) => choice.value === value)?.label}
        <ChevronIcon />
        <ChoiceSelect label={label} value={value} choices={choices} onSelect={onSelect} />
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
