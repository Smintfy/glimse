import { useState, type CSSProperties, type ReactNode } from 'react';
import type { DataSource, Override } from '../types';
import { inspect } from '../utils/format';
import { AlertIcon, BracesIcon, CheckIcon, ChevronIcon, CopyIcon, PickerIcon, WarnIcon } from './icons';
import { Note, Scroller } from './kit';
import { Hinted } from './tip';

const SOURCES: readonly { source: DataSource; label: string }[] = [
  { source: 'recorded', label: 'Recorded' },
  { source: 'fixture', label: 'Fixture' },
  { source: 'live', label: 'Live' },
];

/**
 * Copy JSON copies the shown instance, which is no fixture.
 * Copy context copies the shown context alone, so a fixture file can take it as it is.
 */
const COPY_ACTIONS = {
  json: { name: 'Copy JSON', copied: 'JSON copied', icon: <BracesIcon /> },
  context: { name: 'Copy context', copied: 'Context copied', icon: <CopyIcon /> },
} as const;

export type CopyAction = keyof typeof COPY_ACTIONS;

/** The result of the last copy. It shows for two seconds. */
export interface CopyStatus {
  action: CopyAction;
  ok: boolean;
}

interface ContextTabProps {
  context: unknown;
  override: Override | undefined;
  available: Readonly<Record<DataSource, boolean>>;
  copyStatus: CopyStatus | undefined;
  onSource(source: DataSource): void;
  onCopy(action: CopyAction): void;
}

export function ContextTab({ context, override, available, copyStatus, onSource, onCopy }: ContextTabProps) {
  const fellBack = override?.source === 'live' && !available.recorded && !available.fixture;

  return (
    <>
      {fellBack && (
        <Note tone="warn" icon={<WarnIcon />} part="warning">
          No recording or fixture for this state, so the preview uses the live context.
        </Note>
      )}
      <div className="well">
        <div className="well-bar">
          <SourcePicker override={override} available={available} onSelect={onSource} />
          <span className="spacer" />
          {(['json', 'context'] as const).map((action) => (
            <CopyButton
              key={action}
              action={action}
              status={copyStatus?.action === action ? copyStatus.ok : undefined}
              onClick={() => onCopy(action)}
            />
          ))}
          <span className="sr-only" role="status">
            {copyStatus && (copyStatus.ok ? COPY_ACTIONS[copyStatus.action].copied : 'Copy failed')}
          </span>
        </div>
        <Scroller>
          <JsonView value={context} />
        </Scroller>
      </div>
    </>
  );
}

interface SourcePickerProps {
  override: Override | undefined;
  available: Readonly<Record<DataSource, boolean>>;
  onSelect(source: DataSource): void;
}

/**
 * The source of the context that the tab shows. When the preview can use more than one source, a native select is over
 * the name, as for the instance in the header. A source with no data is off in its menu. With no choice, the name is plain text.
 */
function SourcePicker({ override, available, onSelect }: SourcePickerProps) {
  const selected = override?.source ?? 'live';
  const options = SOURCES.map((option) => ({ ...option, enabled: available[option.source] || option.source === selected }));
  const choice = options.filter((option) => option.enabled).length > 1;

  return (
    // data-source is the source of the preview, so it is unset while the context is the live one of no preview.
    <span className="source" data-part="source" data-source={override?.source} data-static={choice ? undefined : ''}>
      {!choice && <span className="sr-only">Context source: </span>}
      {options.find((option) => option.source === selected)?.label}
      {choice && <PickerIcon />}
      {choice && (
        <select
          aria-label="Context source"
          value={selected}
          onChange={(event) => {
            const next = options.find((option) => option.source === event.target.value);

            if (next) onSelect(next.source);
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

interface CopyButtonProps {
  action: CopyAction;
  /** True after a copy, false after a copy that failed. */
  status: boolean | undefined;
  onClick(): void;
}

function CopyButton({ action, status, onClick }: CopyButtonProps) {
  const { name, icon } = COPY_ACTIONS[action];

  return (
    <Hinted
      target={`copy:${action}`}
      label={status === undefined ? name : status ? 'Copied' : 'Copy failed'}
      tone={status === false ? 'danger' : undefined}
      side="below"
      align="end"
      open={status === false}
    >
      {/* The name stays the same while the icon shows the status, so voice control and tests still find the button. */}
      <button
        type="button"
        className="icon-button"
        aria-label={name}
        data-status={status === undefined ? undefined : status ? 'ok' : 'failed'}
        onClick={onClick}
      >
        {status === undefined ? icon : status ? <CheckIcon /> : <AlertIcon />}
      </button>
    </Hinted>
  );
}

/** Entries shown per object before "… n more", so a huge context doesn't stall the panel. */
const ENTRY_LIMIT = 100;

type DepthStyle = CSSProperties & Record<'--depth', number>;

function JsonView({ value }: { value: unknown }) {
  const inspected = inspect(value);

  return (
    <div className="json" data-testid="kotick-json">
      {inspected.kind === 'branch' && inspected.size > 0 ? (
        <Entries value={value} entries={inspected.entries()} depth={0} ancestors={[]} />
      ) : (
        <JsonEntry value={value} depth={0} ancestors={[]} />
      )}
    </div>
  );
}

function Entries(props: { value: unknown; entries: [string, unknown][]; depth: number; ancestors: unknown[] }) {
  const { entries, depth } = props;
  const ancestors = [...props.ancestors, props.value];

  return (
    <>
      {entries.slice(0, ENTRY_LIMIT).map(([name, item], index) => (
        <JsonEntry key={index} name={name} value={item} depth={depth} ancestors={ancestors} />
      ))}
      {entries.length > ENTRY_LIMIT && (
        <JsonRow depth={depth}>
          <span className="json-value" data-type="special">
            … {entries.length - ENTRY_LIMIT} more
          </span>
        </JsonRow>
      )}
    </>
  );
}

/** A row without a chevron. Its text starts where the keys after a chevron start. */
function JsonRow({ depth, children }: { depth: number; children: ReactNode }) {
  const style: DepthStyle = { '--depth': depth };

  return (
    <div className="json-row" style={style} data-part="json-row">
      {children}
    </div>
  );
}

interface JsonEntryProps {
  name?: string;
  value: unknown;
  depth: number;
  ancestors: unknown[];
}

function JsonEntry({ name, value, depth, ancestors }: JsonEntryProps) {
  // Collapsed branches render no children, so a large context costs only what's expanded.
  const [open, setOpen] = useState(depth < 2);

  const label = name !== undefined && (
    // A real space is after the colon, so that copied text has it.
    <>
      <span className="json-key">{name}</span>
      <span className="json-colon">:</span>{' '}
    </>
  );

  const circular = ancestors.includes(value);
  const inspected = circular ? undefined : inspect(value);

  if (!inspected || inspected.kind === 'leaf' || inspected.size === 0) {
    const text = !inspected ? '[Circular]' : inspected.kind === 'leaf' ? inspected.text : inspected.summary;
    const type = !inspected ? 'special' : inspected.kind === 'leaf' ? inspected.type : 'summary';

    return (
      <JsonRow depth={depth}>
        {label}
        <span className="json-value" data-type={type}>
          {text === 'Array(0)' ? '[]' : text}
        </span>
      </JsonRow>
    );
  }

  const style: DepthStyle = { '--depth': depth };

  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="json-row" style={style}>
        <span className="json-slot">
          <ChevronIcon />
        </span>
        {label}
        <span className="json-value" data-type="summary">
          {inspected.summary}
        </span>
      </summary>
      {open && <Entries value={value} entries={inspected.entries()} depth={depth + 1} ancestors={ancestors} />}
    </details>
  );
}
