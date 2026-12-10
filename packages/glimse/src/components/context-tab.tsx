import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { DataSource, Override } from '../types';
import { inspect } from '../utils/format';
import { AlertIcon, BracesIcon, CheckIcon, ChevronIcon, CopyIcon, PickerIcon, WarnIcon } from './icons';
import { ChoiceSelect, Note, Scroller } from './kit';
import type { Choice } from './kit';
import { Hinted } from './tip';

const SOURCES: ReadonlyArray<Choice<DataSource>> = [
  { value: 'recorded', label: 'Recorded' },
  { value: 'fixture', label: 'Fixture' },
  { value: 'live', label: 'Live' },
];

/**
 * Copy JSON copies the shown instance, which is no fixture.
 * Copy context copies the shown context alone, so a fixture file can take it as it is.
 */
/** A copy fails when the page has no clipboard access, so the status names that fix. */
const COPY_FAILED = 'Not copied. Allow clipboard access.';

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
  onSource: (source: DataSource) => void;
  onCopy: (action: CopyAction) => void;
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
            {copyStatus && (copyStatus.ok ? COPY_ACTIONS[copyStatus.action].copied : COPY_FAILED)}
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
  onSelect: (source: DataSource) => void;
}

/**
 * The source of the context that the tab shows. When the preview can use more than one source, a native select is over
 * the name, as for the instance in the header. A source with no data is off in its menu. With no choice, the name is plain text.
 */
function SourcePicker({ override, available, onSelect }: SourcePickerProps) {
  const selected = override?.source ?? 'live';
  const choices = SOURCES.map((source) => ({ ...source, disabled: !available[source.value] && source.value !== selected }));
  const choice = choices.filter((source) => !source.disabled).length > 1;

  return (
    // data-source is the source of the preview, so it is unset while the context is the live one of no preview.
    <span className="picker" data-part="source" data-source={override?.source} data-static={choice ? undefined : ''}>
      {!choice && <span className="sr-only">Context source: </span>}
      {choices.find((source) => source.value === selected)?.label}
      {choice && <PickerIcon />}
      {choice && <ChoiceSelect label="Context source" value={selected} choices={choices} onSelect={onSelect} />}
    </span>
  );
}

interface CopyButtonProps {
  action: CopyAction;
  /** True after a copy, false after a copy that failed. */
  status: boolean | undefined;
  onClick: () => void;
}

function CopyButton({ action, status, onClick }: CopyButtonProps) {
  const { name, icon } = COPY_ACTIONS[action];

  return (
    <Hinted
      target={`copy:${action}`}
      label={status === undefined ? name : status ? 'Copied' : COPY_FAILED}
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
    <div className="json" data-testid="glimse-json">
      {inspected.kind === 'branch' && inspected.size > 0 ? (
        <Entries value={value} entries={inspected.entries()} depth={0} ancestors={[]} />
      ) : (
        <JsonEntry value={value} depth={0} ancestors={[]} />
      )}
    </div>
  );
}

function Entries(props: { value: unknown; entries: Array<[string, unknown]>; depth: number; ancestors: Array<unknown> }) {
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
  ancestors: Array<unknown>;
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
