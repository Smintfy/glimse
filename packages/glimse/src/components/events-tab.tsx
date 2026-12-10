import { Fragment } from 'react';
import type { EventLogEntry } from '../types';
import { formatTime, summarizePayload } from '../utils/format';
import type { InstanceEntry } from '../utils/model';
import { ChevronIcon, InfoIcon } from './icons';
import { Count, Empty, InstanceLabel, moveRowFocus, Scroller } from './kit';

// Entries have no id, and the ring buffer shifts their positions; React keys come from the objects themselves.
const entryKeys = new WeakMap<EventLogEntry, number>();
let nextEntryKey = 0;

function keyOf(entry: EventLogEntry): number {
  let key = entryKeys.get(entry);

  if (key === undefined) {
    key = nextEntryKey++;
    entryKeys.set(entry, key);
  }

  return key;
}

/** Events that the UI sent one after another, with the same type, payload, instance and state. */
interface Run {
  /** Newest first. */
  entries: Array<EventLogEntry>;
  payload: string;
}

/** Newest run first. */
function runsOf(entries: ReadonlyArray<EventLogEntry>): Array<Run> {
  const runs: Array<Run> = [];

  for (const entry of entries) {
    const payload = summarizePayload(entry.event);
    const run = runs.at(-1);
    const last = run?.entries[0];

    const repeats =
      run !== undefined &&
      last !== undefined &&
      run.payload === payload &&
      last.instanceKey === entry.instanceKey &&
      last.event.type === entry.event.type &&
      last.leaves.join() === entry.leaves.join();

    if (repeats) {
      run.entries.unshift(entry);
    } else {
      runs.push({ entries: [entry], payload });
    }
  }

  return runs.reverse();
}

/** The name of an instance, and its number when its machine has more than one. */
type Label = Pick<InstanceEntry, 'name' | 'ordinal'>;

interface EventsTabProps {
  entries: ReadonlyArray<EventLogEntry>;
  /** The instance on the page. Events from other instances show their label. */
  instanceKey: string;
  /** Falls back to the key itself once the instance is gone. */
  labelOf: (instanceKey: string) => Label;
  onClear: () => void;
}

// The tab names the list, so the well has no title. Clear all is a row under the well, as Release all is under the states.
export function EventsTab({ entries, instanceKey, labelOf, onClear }: EventsTabProps) {
  return (
    <>
      <div className="well">
        {entries.length === 0 ? (
          <Empty icon={<InfoIcon />} title="No blocked events">
            Events that the app sends during a preview show here.
          </Empty>
        ) : (
          <Scroller>
            <ol className="events" aria-label="Blocked events" onKeyDown={(event) => moveRowFocus(event, 'summary')}>
              {runsOf(entries).map((run) => (
                // The oldest entry of a run stays while repeats join it, so an open row stays open.
                <RunRow key={keyOf(run.entries.at(-1) ?? run.entries[0])} run={run} instanceKey={instanceKey} labelOf={labelOf} />
              ))}
            </ol>
          </Scroller>
        )}
      </div>
      {entries.length > 0 && (
        <footer className="footer">
          <button type="button" className="footer-row" onClick={onClear}>
            Clear all
          </button>
        </footer>
      )}
    </>
  );
}

function RunRow({ run, instanceKey, labelOf }: { run: Run; instanceKey: string; labelOf: (instanceKey: string) => Label }) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const count = run.entries.length;
  const instance = labelOf(newest.instanceKey);

  return (
    <li className="event" data-part="log-entry">
      <details>
        <summary className="event-row">
          <span className="slot">
            <ChevronIcon />
          </span>
          <span className="event-type" data-part="event" data-full="">
            {newest.event.type}
          </span>
          {count > 1 && <Count value={count} label="times" part="repeats" />}
          <span className="payload" data-part="payload">
            {run.payload}
          </span>
          {newest.instanceKey !== instanceKey && <InstanceLabel name={instance.name} ordinal={instance.ordinal} />}
        </summary>
        <dl className="details">
          <dt>State</dt>
          <dd data-part="log-state">
            {newest.leaves.map((leaf) => (
              // A long path wraps after a dot, before it wraps inside a key.
              <span key={leaf}>
                {leaf.split('.').map((part, index) => (
                  <Fragment key={index}>
                    {index > 0 && (
                      <>
                        .<wbr />
                      </>
                    )}
                    {part}
                  </Fragment>
                ))}
              </span>
            ))}
          </dd>
          <dt>Instance</dt>
          <dd data-part="log-instance">
            <InstanceLabel name={instance.name} ordinal={instance.ordinal} />
          </dd>
          <dt>{count > 1 ? 'Last sent' : 'Sent'}</dt>
          <dd data-part="log-time">{formatTime(newest.at)}</dd>
          {count > 1 && (
            <>
              <dt>First sent</dt>
              <dd>{formatTime(oldest.at)}</dd>
            </>
          )}
          {run.payload && (
            <>
              <dt>Payload</dt>
              <dd data-part="log-payload">{run.payload}</dd>
            </>
          )}
        </dl>
      </details>
    </li>
  );
}
