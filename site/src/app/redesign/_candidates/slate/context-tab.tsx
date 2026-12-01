'use client';

import { cn } from 'cn';
import { useState } from 'react';
import { AlertIcon, BracesIcon, CheckIcon, ChevronIcon, CopyIcon } from '@/app/redesign/_board/icons';
import {
  availableSources,
  fellBack,
  forced,
  inspect,
  shownContext,
  type CopyAction,
  type Entry,
  type ForcedState,
  type Json,
  type Source,
} from '@/app/redesign/_board/scene';
import { Glyph, Note, Scroller, Tip, type Shared } from './kit';
import s from './slate.module.css';

const SOURCES: readonly { source: Source; label: string; missing: string; align: 'start' | 'center' }[] = [
  { source: 'recorded', label: 'Recorded', missing: 'Nothing recorded for this state yet', align: 'start' },
  { source: 'fixture', label: 'Fixture', missing: 'No fixture for this state', align: 'center' },
  { source: 'live', label: 'Live', missing: 'The live context belongs to another state', align: 'center' },
];

interface SegmentsProps {
  selected: Source;
  available: Record<Source, boolean>;
  force?: { source: Source; state: ForcedState };
  /** The source whose tooltip shows without a pointer. */
  tip?: Source;
  onSelect?(source: Source): void;
}

/** The source of the context of a preview. */
export function Segments({ selected, available, force, tip, onSelect }: SegmentsProps) {
  return (
    <div
      className={s.segments}
      role="radiogroup"
      aria-label="Context source"
      style={{ '--index': SOURCES.findIndex(({ source }) => source === selected) }}
    >
      {SOURCES.map(({ source, label, missing, align }) => {
        const enabled = available[source] || selected === source;

        return (
          <span key={source} className={cn(s.segment, s.tipHost)}>
            <button
              type="button"
              role="radio"
              aria-checked={selected === source}
              disabled={!enabled}
              data-force={force?.source === source ? force.state : undefined}
              onClick={() => onSelect?.(source)}
            >
              {label}
            </button>
            {!enabled && <Tip label={missing} side="below" align={align} open={tip === source} />}
          </span>
        );
      })}
    </div>
  );
}

const COPY = {
  context: { name: 'Copy context', Icon: CopyIcon },
  json: { name: 'Copy JSON', Icon: BracesIcon },
} as const satisfies Record<CopyAction, { name: string; Icon: typeof CopyIcon }>;

interface CopyButtonProps {
  action: CopyAction;
  /** The result of the last copy. It shows for two seconds. */
  status?: 'ok' | 'failed';
  force?: ForcedState;
  tip?: boolean;
  onClick?(): void;
}

export function CopyButton({ action, status, force, tip = false, onClick }: CopyButtonProps) {
  const { name, Icon } = COPY[action];

  return (
    <span className={s.tipHost}>
      <button type="button" className={s.iconButton} aria-label={name} data-status={status} data-force={force} onClick={onClick}>
        {status === 'ok' ? <CheckIcon /> : status === 'failed' ? <AlertIcon /> : <Icon />}
      </button>
      <Tip
        label={status === 'ok' ? 'Copied' : status === 'failed' ? 'Copy failed' : name}
        tone={status === 'failed' ? 'danger' : undefined}
        side="below"
        align="end"
        open={tip || status === 'failed'}
      />
      <span className={s.visuallyHidden} role="status">
        {status === 'ok' ? `${name}: copied` : status === 'failed' ? `${name}: copy failed` : ''}
      </span>
    </span>
  );
}

export function ContextTab({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];

  const [force] = SOURCES.flatMap(({ source }) => {
    const state = forced(view, `source:${source}`);

    return state ? [{ source, state }] : [];
  });

  return (
    <>
      <div className={s.toolbar}>
        {preview ? (
          <Segments
            selected={preview.source}
            available={availableSources(machine, instance, preview)}
            force={force}
            tip={SOURCES.find(({ source }) => view.tooltip === `source:${source}`)?.source}
            onSelect={act.setSource}
          />
        ) : (
          <span className={s.liveLabel}>
            <span className={s.slot}>
              <Glyph kind="live" />
            </span>
            Live context
          </span>
        )}
        <span className={s.spacer} />
        {(['context', 'json'] as const).map((action) => (
          <CopyButton
            key={action}
            action={action}
            status={view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined}
            force={forced(view, `copy:${action}`)}
            tip={view.tooltip === `copy:${action}`}
            onClick={() => act.copy(action)}
          />
        ))}
      </div>
      {fellBack(machine, instance, preview) && (
        <div className={s.notes} data-under="toolbar">
          <Note tone="warn" icon={<AlertIcon />}>
            No recording or fixture for this state, so the preview uses the live context.
          </Note>
        </div>
      )}
      <Scroller>
        <JsonView value={shownContext(machine, instance, preview)} />
      </Scroller>
    </>
  );
}

export function JsonView({ value }: { value: Json }) {
  const inspected = inspect(value);

  return (
    <div className={s.json}>
      {inspected.kind === 'branch' && inspected.entries.length > 0 ? (
        <JsonEntries entries={inspected.entries} more={inspected.more} depth={0} />
      ) : (
        <JsonEntry value={value} depth={0} />
      )}
    </div>
  );
}

function JsonEntries({ entries, more, depth }: { entries: [string, Json][]; more: number; depth: number }) {
  return (
    <>
      {entries.map(([name, item]) => (
        <JsonEntry key={name} name={name} value={item} depth={depth} />
      ))}
      {more > 0 && (
        <div className={s.jsonRow} style={{ '--depth': depth }}>
          <span className={s.jsonSlot} />
          <span className={s.jsonValue} data-type="special">
            … {more} more
          </span>
        </div>
      )}
    </>
  );
}

function JsonEntry({ name, value, depth }: { name?: string; value: Json; depth: number }) {
  // A closed branch renders no children, so a large context costs only what is open.
  const [open, setOpen] = useState(depth < 2);
  const inspected = inspect(value);

  const label = name !== undefined && (
    <>
      <span className={s.jsonKey}>{name}</span>
      <span className={s.jsonColon}>:</span>
    </>
  );

  if (inspected.kind === 'leaf' || inspected.entries.length === 0) {
    return (
      <div className={s.jsonRow} style={{ '--depth': depth }}>
        <span className={s.jsonSlot} />
        {label}
        <span className={s.jsonValue} data-type={inspected.kind === 'leaf' ? inspected.type : 'summary'}>
          {inspected.kind === 'leaf' ? inspected.text : inspected.summary}
        </span>
      </div>
    );
  }

  return (
    <>
      <button type="button" className={s.jsonRow} style={{ '--depth': depth }} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={s.jsonSlot}>
          <ChevronIcon size={12} />
        </span>
        {label}
        <span className={s.jsonValue} data-type="summary">
          {inspected.summary}
        </span>
      </button>
      {open && <JsonEntries entries={inspected.entries} more={inspected.more} depth={depth + 1} />}
    </>
  );
}
