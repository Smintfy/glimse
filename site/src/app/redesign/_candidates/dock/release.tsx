'use client';

import { forced, type ForcedState } from '@/app/redesign/_board/scene';
import { Count, type Shared } from './kit';
import { previewedStates } from './model';
import { Hinted } from './tip';
import s from './dock.module.css';

interface ReleaseProps {
  /** The count of the previewed states. */
  count: number;
  force?: ForcedState;
  onClick?(): void;
}

/** The row at the bottom of a page while a preview is on. */
export function Release({ count, force, onClick }: ReleaseProps) {
  return (
    <button type="button" className={s.footerRow} data-force={force} onClick={onClick}>
      Release all
      <Count value={count} label={count === 1 ? 'previewed state' : 'previewed states'} />
    </button>
  );
}

export function ReleaseFooter({ scene, view, act }: Shared) {
  const count = previewedStates(scene);

  if (count === 0) return null;

  return (
    <footer className={s.footer}>
      <Hinted view={view} target="release-all" label="Release every preview" keys="Esc" side="above" align="start" open={view.tooltip === 'release'} className={s.footerHost}>
        <Release count={count} force={forced(view, 'release-all') ?? forced(view, 'release')} onClick={() => act.release()} />
      </Hinted>
    </footer>
  );
}
