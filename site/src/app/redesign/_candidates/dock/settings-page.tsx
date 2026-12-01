'use client';

import { Fragment } from 'react';
import { shortcutRows, type Scene } from '@/app/redesign/_board/scene';
import { Scroller } from './kit';
import s from './dock.module.css';

export function Keys({ keys }: { keys: readonly string[] }) {
  return (
    <span className={s.keys}>
      {keys.map((key) => (
        <kbd key={key} className={s.keycap}>
          {key}
        </kbd>
      ))}
    </span>
  );
}

/** The keyboard shortcuts, in groups by the place where they work. */
export function SettingsPage({ scene }: { scene: Scene }) {
  const rows = shortcutRows(scene);

  return (
    <Scroller>
      <ul className={s.settings}>
        {rows.map(({ where, keys, action }, index) => (
          <Fragment key={`${where} ${action}`}>
            {rows[index - 1]?.where !== where && <li className={s.settingsGroup}>{where}</li>}
            <li className={s.setting}>
              {action.replace('the panel', 'the toolbar')}
              <Keys keys={keys} />
            </li>
          </Fragment>
        ))}
      </ul>
    </Scroller>
  );
}
