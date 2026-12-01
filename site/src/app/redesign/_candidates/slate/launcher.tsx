'use client';

import { useState } from 'react';
import { EyeIcon, SealIcon } from '@/app/redesign/_board/icons';
import { forced, leafKey, previewCount, type ForcedState, type Scene } from '@/app/redesign/_board/scene';
import { Tip, type Shared } from './kit';
import s from './slate.module.css';

/** What the pill says during a preview: the state of one preview, or the number of previews. */
export function launcherLabel(scene: Scene): string | undefined {
  const count = previewCount(scene);

  if (count === 0) return undefined;

  if (count > 1) return `${count} previews`;
  const [{ requested }] = Object.values(scene.previews);
  const key = leafKey(requested[0]);

  return requested.length === 1 ? key : `${key} +${requested.length - 1}`;
}

interface LauncherButtonProps {
  /** The accessible name. */
  name: string;
  /** The text of the pill. Undefined while no preview is on. */
  label: string | undefined;
  open?: boolean;
  force?: ForcedState;
  onClick?(): void;
}

export function LauncherButton({ name, label, open = false, force, onClick }: LauncherButtonProps) {
  // The last label stays in the pill while it closes, so that the text does not go before the width.
  const [kept, setKept] = useState(label);

  if (label !== undefined && label !== kept) setKept(label);

  return (
    <button
      type="button"
      className={s.launcher}
      aria-label={name}
      aria-expanded={open}
      data-previewing={label !== undefined || undefined}
      data-force={force}
      onClick={onClick}
    >
      <span className={s.launcherIcon}>
        <SealIcon size={18} className={s.launcherSeal} />
        <EyeIcon className={s.launcherEye} />
      </span>
      <span className={s.launcherLabel}>
        <span className={s.launcherText}>{label ?? kept}</span>
      </span>
    </button>
  );
}

export function Launcher({ scene, view, act }: Shared) {
  const count = previewCount(scene);

  return (
    <div className={s.dock}>
      <LauncherButton
        name={count === 0 ? 'Kotick' : `Kotick, ${count} preview${count === 1 ? '' : 's'} active`}
        label={launcherLabel(scene)}
        open={view.open}
        force={forced(view, 'launcher')}
        onClick={() => act.setOpen(!view.open)}
      />
      <Tip
        label={view.open ? 'Close' : 'Kotick'}
        keys={scene.shortcut}
        side={view.corner.endsWith('left') ? 'right' : 'left'}
        open={view.tooltip === 'launcher'}
      />
    </div>
  );
}
