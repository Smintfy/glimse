import { AlertIcon, EyeIcon } from '@/app/redesign/_board/icons';
import type { Showing } from './model';
import s from './remote.module.css';

/** The mark of what the app shows: a green dot for the live state, an eye for a preview. */
export function ShowingGlyph({ mode }: { mode: Showing['mode'] }) {
  if (mode === 'preview') return <EyeIcon />;

  if (mode === 'undeclared') return <AlertIcon className={s.warnIcon} />;

  if (mode === 'none') return null;

  return (
    <span className={s.slot}>
      <span className={s.glyph} data-kind="live" />
    </span>
  );
}

/** The label of the state button. */
export function Face({ showing }: { showing: Showing }) {
  return (
    <>
      <ShowingGlyph mode={showing.mode} />
      <span className={s.stateName} data-plain={showing.leaf === undefined || undefined}>
        {showing.text}
      </span>
      {showing.more > 0 && <span className={s.more}>+{showing.more}</span>}
    </>
  );
}
