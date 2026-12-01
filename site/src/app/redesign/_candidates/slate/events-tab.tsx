'use client';

import { BoltIcon, ChevronIcon } from '@/app/redesign/_board/icons';
import { forced, formatClock, formatTime, labelOf, runsOf, type Entry, type ForcedState, type Run } from '@/app/redesign/_board/scene';
import { moveFocus, Scroller, type Shared } from './kit';
import s from './slate.module.css';

interface RunRowProps {
  run: Run;
  open: boolean;
  /** The label of the instance that got the event. */
  instance: string;
  /** The event is from an instance that the page does not show, so the row names it. */
  foreign: boolean;
  force?: ForcedState;
  onClick?(): void;
}

/** One blocked event, or a run of equal events. */
export function RunRow({ run, open, instance, foreign, force, onClick }: RunRowProps) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const count = run.entries.length;

  return (
    <li>
      <button type="button" className={s.entryRow} aria-expanded={open} data-force={force} onClick={onClick}>
        <span className={s.slot}>
          <ChevronIcon size={12} />
        </span>
        <span className={s.eventType}>{newest.type}</span>
        {count > 1 && <span className={s.repeats}>×{count}</span>}
        <span className={s.payload}>{run.payload}</span>
        {foreign && <span className={s.from}>{instance}</span>}
        <span className={s.time}>{formatClock(newest.at)}</span>
      </button>
      {open && (
        <dl className={s.details}>
          <dt>State</dt>
          <dd data-code>
            {newest.leaves.map((leaf) => (
              <span key={leaf}>{leaf}</span>
            ))}
          </dd>
          <dt>Instance</dt>
          <dd data-code>{instance}</dd>
          <dt>{count > 1 ? 'Last sent' : 'Sent'}</dt>
          <dd>{formatTime(newest.at)}</dd>
          {count > 1 && (
            <>
              <dt>First sent</dt>
              <dd>{formatTime(oldest.at)}</dd>
            </>
          )}
          {run.payload !== '' && (
            <>
              <dt>Payload</dt>
              <dd data-code>{run.payload}</dd>
            </>
          )}
        </dl>
      )}
    </li>
  );
}

export function EventsTab({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const runs = runsOf(scene.log);
  const previewing = scene.previews[entry.instance.key] !== undefined;

  return (
    <>
      <div className={s.toolbar}>
        <span className={s.toolbarLabel}>{previewing ? 'Blocked during this preview' : 'Blocked during a preview'}</span>
        <span className={s.spacer} />
        {runs.length > 0 && (
          <button type="button" className={s.textButton} data-force={forced(view, 'clear')} onClick={act.clearLog}>
            Clear
          </button>
        )}
      </div>
      {runs.length === 0 ? (
        <div className={s.empty}>
          <span className={s.emptyMark}>
            <BoltIcon />
          </span>
          <h3 className={s.emptyTitle}>No blocked events</h3>
          <p>Events that the UI sends during a preview show here.</p>
        </div>
      ) : (
        <Scroller>
          <ol className={s.events} onKeyDown={(event) => moveFocus(event, 'button')}>
            {runs.map((run, position) => (
              <RunRow
                key={run.entries.at(-1)?.at}
                run={run}
                open={view.openEntries.includes(position)}
                instance={labelOf(scene, run.entries[0].instanceKey)}
                foreign={run.entries[0].instanceKey !== entry.instance.key}
                force={forced(view, `entry:${position}`)}
                onClick={() => act.toggleEntry(position)}
              />
            ))}
          </ol>
        </Scroller>
      )}
    </>
  );
}
