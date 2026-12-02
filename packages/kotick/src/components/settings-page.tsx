import { Fragment } from 'react';
import { isApple } from '../utils/shortcut';
import { Scroller } from './kit';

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
  /** Undefined while the shortcut is off. */
  shortcutLabel: string | undefined;
}

/** The keyboard shortcuts, in groups by the place where they work. */
export function SettingsPage({ shortcutLabel }: SettingsPageProps) {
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
