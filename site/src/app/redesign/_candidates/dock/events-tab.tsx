'use client';

import { forced, formatTime, runsOf, type Entry, type ForcedState, type Run } from '@/app/redesign/_board/scene';
import { ChevronIcon, InfoIcon } from './icons';
import { Count, Empty, InstanceLabel, moveFocus, Scroller, type Shared } from './kit';
import { instanceParts, type LabelParts } from './model';
import s from './dock.module.css';

interface RunRowProps {
  run: Run;
  open: boolean;
  /** The label of the instance that got the event. */
  instance: LabelParts;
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
    <li className={s.event}>
      <button type="button" className={s.eventRow} aria-expanded={open} data-force={force} onClick={onClick}>
        <span className={s.slot}>
          <ChevronIcon />
        </span>
        <span className={s.eventType} data-full>
          {newest.type}
        </span>
        {count > 1 && <Count value={count} label="times" />}
        <span className={s.payload}>{run.payload}</span>
        {foreign && <InstanceLabel {...instance} />}
      </button>
      {open && (
        <dl className={s.details}>
          <dt>State</dt>
          <dd>
            {newest.leaves.map((leaf) => (
              <span key={leaf}>{leaf}</span>
            ))}
          </dd>
          <dt>Instance</dt>
          <dd>
            <InstanceLabel {...instance} />
          </dd>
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
              <dd>{run.payload}</dd>
            </>
          )}
        </dl>
      )}
    </li>
  );
}

export function EventsTab({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const runs = runsOf(scene.log);

  // The tab names the list, so the well has no label. Clear is a row under the well, as Release all is under the states.
  return (
    <>
      <div className={s.well}>
        {runs.length === 0 ? (
          <Empty icon={<InfoIcon />} title="No blocked events">
            Events that the app sends during a preview show here.
          </Empty>
        ) : (
          <Scroller>
            <ol className={s.events} onKeyDown={(event) => moveFocus(event, 'button')}>
              {runs.map((run, position) => (
                <RunRow
                  key={run.entries.at(-1)?.at}
                  run={run}
                  open={view.openEntries.includes(position)}
                  instance={instanceParts(scene, run.entries[0].instanceKey)}
                  foreign={run.entries[0].instanceKey !== entry.instance.key}
                  force={forced(view, `entry:${position}`)}
                  onClick={() => act.toggleEntry(position)}
                />
              ))}
            </ol>
          </Scroller>
        )}
      </div>
      {runs.length > 0 && (
        <footer className={s.footer}>
          <button type="button" className={s.footerRow} data-force={forced(view, 'clear')} onClick={act.clearLog}>
            Clear all
          </button>
        </footer>
      )}
    </>
  );
}
