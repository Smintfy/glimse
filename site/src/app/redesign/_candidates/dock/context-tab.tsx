'use client';

import { useState } from 'react';
import { AlertIcon, BracesIcon, CheckIcon, CopyIcon, PickerIcon } from '@/app/redesign/_board/icons';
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
  type View,
} from '@/app/redesign/_board/scene';
import { ChevronIcon, WarnIcon } from './icons';
import { Note, Scroller, type Shared } from './kit';
import { Hinted } from './tip';
import s from './dock.module.css';

const SOURCES: readonly { source: Source; label: string }[] = [
  { source: 'recorded', label: 'Recorded' },
  { source: 'fixture', label: 'Fixture' },
  { source: 'live', label: 'Live' },
];

interface SourcePickerProps {
  selected: Source;
  /** The sources that have data for the preview. A context with no preview has none to give. */
  available?: Record<Source, boolean>;
  force?: ForcedState;
  onSelect?(source: Source): void;
}

/**
 * The source of the context that the tab shows. When the preview can use more than one source, a native select is over
 * the name, as for the instance in the header. A source with no data is off in its menu. With no choice, the name is plain text.
 */
export function SourcePicker({ selected, available, force, onSelect }: SourcePickerProps) {
  const options = SOURCES.map((option) => ({ ...option, enabled: available?.[option.source] === true || option.source === selected }));
  const choice = options.filter((option) => option.enabled).length > 1;

  return (
    <span className={s.source} data-static={!choice || undefined} data-force={force}>
      {!choice && <span className={s.srOnly}>Context source: </span>}
      {options.find((option) => option.source === selected)?.label}
      {choice && <PickerIcon size={12} />}
      {choice && (
        <select
          aria-label="Context source"
          value={selected}
          onChange={(event) => {
            const next = options.find((option) => option.source === event.target.value);

            if (next) onSelect?.(next.source);
          }}
        >
          {options.map(({ source, label, enabled }) => (
            <option key={source} value={source} disabled={!enabled}>
              {label}
            </option>
          ))}
        </select>
      )}
    </span>
  );
}

const COPY = {
  json: { name: 'Copy JSON', Icon: BracesIcon },
  context: { name: 'Copy context', Icon: CopyIcon },
} as const satisfies Record<CopyAction, { name: string; Icon: typeof CopyIcon }>;

interface CopyButtonProps {
  view: View;
  action: CopyAction;
  /** The result of the last copy. It shows for two seconds. */
  status?: 'ok' | 'failed';
  force?: ForcedState;
  onClick?(): void;
}

export function CopyButton({ view, action, status, force, onClick }: CopyButtonProps) {
  const { name, Icon } = COPY[action];

  return (
    <Hinted
      view={view}
      target={`copy:${action}`}
      label={status === 'ok' ? 'Copied' : status === 'failed' ? 'Copy failed' : name}
      tone={status === 'failed' ? 'danger' : undefined}
      side="below"
      align="end"
      open={status === 'failed'}
    >
      <button type="button" className={s.iconButton} aria-label={name} data-status={status} data-force={force} onClick={onClick}>
        {status === 'ok' ? <CheckIcon /> : status === 'failed' ? <AlertIcon /> : <Icon />}
      </button>
      <span className={s.srOnly} role="status">
        {status === 'ok' ? `${name}: copied` : status === 'failed' ? `${name}: copy failed` : ''}
      </span>
    </Hinted>
  );
}

export function ContextTab({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const fallback = fellBack(machine, instance, preview);

  // A specimen puts the pointer or the focus on one source. This control is one part, so it takes the state of each of them.
  const [force] = SOURCES.flatMap(({ source }) => forced(view, `source:${source}`) ?? []);

  return (
    <>
      {fallback && (
        <Note tone="warn" icon={<WarnIcon />}>
          No recording or fixture for this state, so the preview uses the live context.
        </Note>
      )}
      <div className={s.well}>
        <div className={s.wellBar}>
          <SourcePicker
            selected={preview?.source ?? 'live'}
            available={preview && availableSources(machine, instance, preview)}
            force={force}
            onSelect={act.setSource}
          />
          <span className={s.spacer} />
          {(['json', 'context'] as const).map((action) => (
            <CopyButton
              key={action}
              view={view}
              action={action}
              status={view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined}
              force={forced(view, `copy:${action}`)}
              onClick={() => act.copy(action)}
            />
          ))}
        </div>
        <Scroller>
          <JsonView value={shownContext(machine, instance, preview)} />
        </Scroller>
      </div>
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
          <ChevronIcon />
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
