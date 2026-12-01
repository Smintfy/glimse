'use client';

import { cn } from 'cn';
import { useState } from 'react';
import { ChevronIcon } from '@/app/redesign/_board/icons';
import {
  availableSources,
  fellBack,
  forced,
  formatClock,
  formatTime,
  inspect,
  labelOf,
  previewCount,
  runsOf,
  shownContext,
  type CopyAction,
  type Entry,
  type ForcedState,
  type Json,
  type LogEntry,
  type Run,
  type Source,
  type ValueKind,
} from '@/app/redesign/_board/scene';
import s from './bench.module.css';
import { Hint, Note, Scroller, type Shared } from './shared';
import { tip } from './tips';

const PANES = ['context', 'events'] as const;

export type Pane = (typeof PANES)[number];

interface TabsProps {
  pane: Pane;
  /** No machine is selected, so the tabs select nothing. */
  off?: boolean;
  /** The count of blocked events. */
  events: number;
  /** A preview is on, so the count is in the color of the preview. */
  previewing: boolean;
  onPick?(pane: Pane): void;
}

export function Tabs({ pane, off = false, events, previewing, onPick }: TabsProps) {
  return (
    <div className={cn(s.colTitle, s.tabs)} role="tablist" aria-label="Detail">
      {PANES.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          className={s.tab}
          aria-selected={!off && pane === name}
          aria-disabled={off || undefined}
          onClick={off ? undefined : () => onPick?.(name)}
        >
          <span className={s.colName}>{name}</span>
          {name === 'events' && events > 0 && (
            <span key={events} className={s.tabCount} data-previewing={previewing || undefined}>
              {events}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

const SOURCES: readonly { source: Source; short: string; missing: string }[] = [
  { source: 'recorded', short: 'rec', missing: 'Nothing recorded for this state yet' },
  { source: 'fixture', short: 'fix', missing: 'No fixture for this state' },
  { source: 'live', short: 'live', missing: 'The live context belongs to another state' },
];

interface SourcesProps {
  selected: Source;
  available: Record<Source, boolean>;
  forceOf?(source: Source): ForcedState | undefined;
  onPick?(source: Source): void;
}

/** The source of the context of a preview. A source with no data stays in the row, and its tooltip says why it is off. */
export function Sources({ selected, available, forceOf, onPick }: SourcesProps) {
  return (
    <div className={s.sources} role="radiogroup" aria-label="Context source">
      {SOURCES.map(({ source, short, missing }) => {
        const enabled = available[source] || selected === source;

        return (
          <button
            key={source}
            type="button"
            role="radio"
            className={s.source}
            aria-label={source}
            aria-checked={selected === source}
            aria-disabled={!enabled || undefined}
            data-force={forceOf?.(source)}
            {...(enabled ? undefined : tip(missing, { id: `source:${source}`, side: 'below', align: 'start' }))}
            onClick={enabled ? () => onPick?.(source) : undefined}
          >
            <span>{source}</span>
            <span>{short}</span>
          </button>
        );
      })}
    </div>
  );
}

const COPIES: Record<CopyAction, { label: string; name: string; hint: string }> = {
  context: { label: 'copy', name: 'Copy context', hint: 'Copy the context' },
  json: { label: 'json', name: 'Copy JSON', hint: 'Copy the state and the context as JSON' },
};

interface CopyButtonProps {
  action: CopyAction;
  status?: 'ok' | 'failed';
  force?: ForcedState;
  onCopy?(): void;
}

export function CopyButton({ action, status, force, onCopy }: CopyButtonProps) {
  const { label, name, hint } = COPIES[action];

  return (
    <button
      type="button"
      className={s.copyButton}
      aria-label={name}
      data-status={status}
      data-force={force}
      {...tip(hint, { id: `copy:${action}`, side: 'below', align: 'end' })}
      onClick={onCopy}
    >
      <span>{status === 'ok' ? 'copied' : status === 'failed' ? 'failed' : label}</span>
    </button>
  );
}

function ContextTools({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];

  return (
    <div className={s.toolRow}>
      {preview ? (
        <Sources
          selected={preview.source}
          available={availableSources(machine, instance, preview)}
          forceOf={(source) => forced(view, `source:${source}`)}
          onPick={act.setSource}
        />
      ) : (
        <span className={s.liveLabel}>live</span>
      )}
      <span className={s.spacer} />
      {(['context', 'json'] as const).map((action) => (
        <CopyButton
          key={action}
          action={action}
          status={view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined}
          force={forced(view, `copy:${action}`)}
          onCopy={() => act.copy(action)}
        />
      ))}
    </div>
  );
}

interface JsonLineProps {
  name?: string;
  type: ValueKind | 'summary';
  text: string;
  depth: number;
}

/** A value with no children. */
export function JsonLine({ name, type, text, depth }: JsonLineProps) {
  return (
    <div className={s.jsonRow} style={{ '--depth': depth }}>
      <span className={s.slot} />
      <JsonName name={name} />
      <span className={s.jsonValue} data-type={type}>
        {text}
      </span>
    </div>
  );
}

function JsonName({ name }: { name: string | undefined }) {
  if (name === undefined) return null;

  return (
    <>
      <span className={s.jsonKey}>{name}</span>
      <span className={s.jsonColon}>:</span>
    </>
  );
}

function JsonEntries({ entries, more, depth }: { entries: [string, Json][]; more: number; depth: number }) {
  return (
    <>
      {entries.map(([name, item]) => (
        <JsonEntry key={name} name={name} value={item} depth={depth} />
      ))}
      {more > 0 && <JsonLine type="special" text={`… ${more} more`} depth={depth} />}
    </>
  );
}

function JsonEntry({ name, value, depth }: { name?: string; value: Json; depth: number }) {
  // A closed branch renders no children, so a large context costs only what is open.
  const [open, setOpen] = useState(depth < 2);
  const inspected = inspect(value);

  if (inspected.kind === 'leaf') return <JsonLine name={name} type={inspected.type} text={inspected.text} depth={depth} />;

  if (inspected.entries.length === 0) return <JsonLine name={name} type="summary" text={inspected.summary} depth={depth} />;

  return (
    <>
      <button type="button" className={s.jsonRow} style={{ '--depth': depth }} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={s.slot}>
          <ChevronIcon size={12} />
        </span>
        <JsonName name={name} />
        <span className={s.jsonValue} data-type="summary">
          {inspected.summary}
        </span>
      </button>
      {open && <JsonEntries entries={inspected.entries} more={inspected.more} depth={depth + 1} />}
    </>
  );
}

function JsonView({ value }: { value: Json }) {
  const inspected = inspect(value);

  return (
    <Scroller className={s.json}>
      {inspected.kind === 'branch' && inspected.entries.length > 0 ? (
        <JsonEntries entries={inspected.entries} more={inspected.more} depth={0} />
      ) : (
        <JsonEntry value={value} depth={0} />
      )}
    </Scroller>
  );
}

interface EventRowProps {
  type: string;
  /** How many times the UI sent the event one after another. */
  count: number;
  payload: string;
  /** The label of the instance, for an event from an instance that the panel does not show. */
  from?: string;
  time: string;
  open: boolean;
  force?: ForcedState;
  onToggle?(): void;
}

export function EventRow({ type, count, payload, from, time, open, force, onToggle }: EventRowProps) {
  return (
    <button type="button" className={cn(s.row, s.node)} data-row aria-expanded={open} data-force={force} onClick={onToggle}>
      <span className={s.slot}>
        <ChevronIcon size={12} />
      </span>
      <span className={s.eventType}>{type}</span>
      {count > 1 && (
        <span key={count} className={s.repeats}>
          ×{count}
        </span>
      )}
      <span className={s.payload}>{payload}</span>
      {from !== undefined && <span className={s.from}>{from}</span>}
      <span className={s.time}>{time}</span>
    </button>
  );
}

export function EventDetails({ run, instance }: { run: Run; instance: string }) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const repeated = run.entries.length > 1;

  return (
    <dl className={s.details}>
      <dt>state</dt>
      <dd>
        {newest.leaves.map((leaf) => (
          <span key={leaf}>{leaf}</span>
        ))}
      </dd>
      <dt>instance</dt>
      <dd>{instance}</dd>
      <dt>{repeated ? 'last sent' : 'sent'}</dt>
      <dd>{formatTime(newest.at)}</dd>
      {repeated && (
        <>
          <dt>first sent</dt>
          <dd>{formatTime(oldest.at)}</dd>
        </>
      )}
      {run.payload !== '' && (
        <>
          <dt>payload</dt>
          <dd>{run.payload}</dd>
        </>
      )}
    </dl>
  );
}

// An entry has no id, and two events can have the same time. So the key of a row comes from the entry itself.
const entryKeys = new WeakMap<LogEntry, number>();
let nextEntryKey = 0;

function keyOf(entry: LogEntry): number {
  const known = entryKeys.get(entry);

  if (known !== undefined) return known;
  entryKeys.set(entry, nextEntryKey);

  return nextEntryKey++;
}

function Events({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const runs = runsOf(scene.log);

  if (runs.length === 0) return <Hint title="No blocked events">Events that the UI sends during a preview show here.</Hint>;

  return (
    <Scroller>
      <ol className={s.rows}>
        {runs.map((run, position) => {
          const [newest] = run.entries;
          const open = view.openEntries.includes(position);

          return (
            // The oldest entry of a run stays while repeats join it, so the row stays the same row.
            <li key={keyOf(run.entries.at(-1) ?? newest)} className={s.entry}>
              <EventRow
                type={newest.type}
                count={run.entries.length}
                payload={run.payload}
                from={newest.instanceKey === entry.instance.key ? undefined : labelOf(scene, newest.instanceKey)}
                time={formatClock(newest.at)}
                open={open}
                force={forced(view, `entry:${position}`)}
                onToggle={() => act.toggleEntry(position)}
              />
              {open && <EventDetails run={run} instance={labelOf(scene, newest.instanceKey)} />}
            </li>
          );
        })}
      </ol>
    </Scroller>
  );
}

export function DetailColumn({ scene, view, act, entry }: Shared & { entry: Entry | undefined }) {
  const pane: Pane = view.tab === 'events' ? 'events' : 'context';
  const preview = entry && scene.previews[entry.instance.key];

  return (
    <div className={s.column} data-column="detail">
      <div className={s.colHead}>
        <Tabs pane={pane} off={!entry} events={scene.log.length} previewing={previewCount(scene) > 0} onPick={act.setTab} />
        {entry && pane === 'context' && <ContextTools scene={scene} view={view} act={act} entry={entry} />}
        {entry && pane === 'events' && (
          <div className={s.toolRow}>
            <span className={s.toolLabel}>blocked during a preview</span>
            <span className={s.spacer} />
            {scene.log.length > 0 && (
              <button
                type="button"
                className={s.textButton}
                data-force={forced(view, 'clear')}
                {...tip('Clear the list', { id: 'clear', side: 'below', align: 'end' })}
                onClick={act.clearLog}
              >
                clear
              </button>
            )}
          </div>
        )}
        {entry && pane === 'context' && fellBack(entry.machine, entry.instance, preview) && (
          <Note tone="warn">No recording or fixture for this state, so the preview uses the live context.</Note>
        )}
      </div>
      {!entry ? (
        <Hint title="Select a machine">Its context and its blocked events show here.</Hint>
      ) : pane === 'context' ? (
        <JsonView key={entry.instance.key} value={shownContext(entry.machine, entry.instance, preview)} />
      ) : (
        <Events key={entry.instance.key} scene={scene} view={view} act={act} entry={entry} />
      )}
    </div>
  );
}
