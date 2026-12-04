import { Fragment } from 'react';
import type { Position } from '../types';
import { POSITIONS } from '../utils/position';
import { isApple } from '../utils/shortcut';
import { ForwardIcon, PickerIcon } from './icons';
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
  position: Position;
  /** The user selects a position. A drag of the toolbar changes the same setting. */
  onPosition(position: Position): void;
  onShortcuts(): void;
}

/** The position of the toolbar and the panel, and a row that opens the keyboard shortcuts. */
export function SettingsPage({ position, onPosition, onShortcuts }: SettingsPageProps) {
  return (
    <div className="page">
      <Scroller>
        <div className="settings settings-menu">
          <div className="setting">
            <span>Position</span>
            <span className="picker" data-part="position">
              {POSITION_LABELS[position]}
              <PickerIcon />
              <select
                aria-label="Position"
                value={position}
                onChange={(event) => {
                  const next = POSITIONS.find((each) => each === event.target.value);

                  if (next) onPosition(next);
                }}
              >
                {POSITIONS.map((each) => (
                  <option key={each} value={each}>
                    {POSITION_LABELS[each]}
                  </option>
                ))}
              </select>
            </span>
          </div>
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
