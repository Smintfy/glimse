'use client';

import { cn } from 'cn';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertIcon,
  BoltIcon,
  CheckIcon,
  ChevronIcon,
  ChildIcon,
  CopyIcon,
  LockIcon,
  PickerIcon,
  SealIcon,
  WindowIcon,
} from '@/app/redesign/_board/icons';
import {
  availableSources,
  canPreview,
  childrenOf,
  fellBack,
  forced,
  formatClock,
  formatTime,
  inspect,
  isChildOnly,
  isLeaf,
  labelOf,
  leafStatus,
  leavesWithoutData,
  isUndeclared,
  previewCount,
  runsOf,
  shownContext,
  type Actions,
  type CopyAction,
  type Entry,
  type Json,
  type Machine,
  type Run,
  type Scene,
  type Source,
  type StateNode,
  type View,
} from '@/app/redesign/_board/scene';
import { ShowingGlyph } from './face';
import { CopyJsonIcon } from './icons';
import { keyRows, POPOVER_TITLES, showingOfMachine, type PopoverId } from './model';
import { Hinted } from './tip';
import s from './remote.module.css';

export interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
}

interface PopoverProps extends Shared {
  id: PopoverId;
  entry: Entry | undefined;
  /** The popover fades out. */
  leaving: boolean;
  /** The bar opens at the same time, so the popover comes in after it. */
  late: boolean;
}

export function Popover({ id, entry, leaving, late, ...shared }: PopoverProps) {
  return (
    <section
      className={s.popover}
      data-popover={id}
      data-leaving={leaving || undefined}
      data-late={late || undefined}
      aria-label={POPOVER_TITLES[id]}
      inert={leaving}
    >
      {id === 'machines' && <Machines {...shared} entry={entry} />}
      {id === 'states' && entry && <States key={entry.instance.key} {...shared} entry={entry} />}
      {id === 'context' && entry && <Context {...shared} entry={entry} />}
      {id === 'events' && <Events {...shared} entry={entry} />}
      {id === 'settings' && <Shortcuts scene={shared.scene} />}
    </section>
  );
}

function Machines({ scene, view, act, entry }: Shared & { entry: Entry | undefined }) {
  const count = previewCount(scene);

  return (
    <>
      <header className={s.head}>
        <h2 className={s.title}>Machines</h2>
        {scene.machines.length > 0 && <span className={s.counter}>{scene.machines.length}</span>}
      </header>
      <div className={s.body}>
        {scene.machines.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyMark}>
              <SealIcon size={22} />
            </span>
            <h3 className={s.emptyTitle}>No machines yet</h3>
            <p>
              Hooks from <code>kotick/xstate</code> and <code>kotick/reducer</code> register their machines as they mount.{' '}
              <code>connect()</code> registers XState actors created outside React.
            </p>
          </div>
        ) : (
          <ul className={s.list}>
            {scene.machines.map((machine) => (
              <li key={machine.id}>
                <MachineRow scene={scene} view={view} act={act} machine={machine} picked={entry ? entry.machine.id === machine.id : undefined} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className={s.strip}>
        <PagePath view={view} pathname={scene.pathname} />
        {count > 0 && (
          <Hinted view={view} target="release-all" label="Release all previews" keys="Esc" align="end">
            <button type="button" className={s.action} data-tone="accent" data-force={forced(view, 'release-all')} onClick={() => act.release()}>
              Release all
              <span className={s.pill}>{count}</span>
            </button>
          </Hinted>
        )}
      </footer>
    </>
  );
}

interface MachineRowProps extends Shared {
  machine: Machine;
  /** Undefined when the toolbar shows no machine, so the rows have no column for the check. */
  picked: boolean | undefined;
}

function MachineRow({ scene, view, act, machine, picked }: MachineRowProps) {
  const showing = showingOfMachine(scene, machine);

  return (
    <button
      type="button"
      className={s.machineRow}
      data-row
      aria-current={picked || undefined}
      data-force={forced(view, `machine:${machine.id}`)}
      onClick={() => act.openMachine(machine.id)}
    >
      <span className={s.rowName}>{machine.id}</span>
      {machine.instances.length > 1 && (
        <span className={s.times}>
          ×{machine.instances.length}
          <span className={s.visuallyHidden}> instances</span>
        </span>
      )}
      {isChildOnly(machine) && <span className={s.tag}>child</span>}
      <span className={s.spacer} />
      <span className={s.showing} data-mode={showing.mode}>
        <ShowingGlyph mode={showing.mode} />
        <span>
          {showing.text}
          {showing.more > 0 && ` +${showing.more}`}
        </span>
      </span>
      {picked !== undefined && <span className={s.check}>{picked && <CheckIcon />}</span>}
    </button>
  );
}

/** The path of the page. Its tooltip gives the whole path, and shows only when the strip cuts the path. */
function PagePath({ view, pathname }: { view: View; pathname: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);

  useLayoutEffect(() => {
    const element = text.current;

    if (element) setCut(element.scrollWidth > element.clientWidth);
  });

  return (
    <Hinted view={view} target="path" label={pathname} align="start" quiet={!cut} className={s.path}>
      <WindowIcon size={14} />
      <span ref={text} className={s.pathText}>
        <bdi>{pathname}</bdi>
      </span>
    </Hinted>
  );
}

function Codes({ items }: { items: readonly string[] }) {
  return items.map((item, index) => (
    <Fragment key={item}>
      {index > 0 && ', '}
      <code>{item}</code>
    </Fragment>
  ));
}

/** The distance that a row keeps from an edge of its scroll area, so that the fade of the edge is not on the row. */
const AREA_INSET = 28;

function States(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const { parentKey } = instance;
  const preview = scene.previews[instance.key];
  const noData = leavesWithoutData(entry);
  const children = childrenOf(scene, instance.key);
  const many = machine.instances.length > 1;
  const tree = useRef<HTMLUListElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState(0);
  const held = preview?.requested[0];

  // A popover over the bar grows up. A tree that gets shorter moves the group under the pointer.
  // So the tree keeps the greatest height that it had for this instance. A popover under the bar has no such problem.
  const grounded = view.corner.startsWith('bottom');

  useLayoutEffect(() => {
    setFloor((current) => (grounded ? Math.max(current, tree.current?.offsetHeight ?? 0) : 0));
  }, [view.collapsed, grounded]);

  // The stepper changes the previewed leaf while the pointer is on the bar, so the tree scrolls to the leaf.
  // The scroll is by hand, because scrollIntoView() also scrolls the page.
  useLayoutEffect(() => {
    const frame = area.current?.getBoundingClientRect();
    const row = held === undefined ? undefined : area.current?.querySelector(`[data-leaf="${CSS.escape(held)}"]`)?.getBoundingClientRect();

    if (!area.current || !frame || !row) return;

    if (row.top < frame.top + AREA_INSET) area.current.scrollTop -= frame.top + AREA_INSET - row.top;
    else if (row.bottom > frame.bottom - AREA_INSET) area.current.scrollTop += row.bottom - frame.bottom + AREA_INSET;
  }, [held]);

  return (
    <>
      <header className={s.head} data-picker={many || undefined}>
        {many ? (
          <div className={s.picker}>
            <select aria-label="Instance" value={instance.key} data-force={forced(view, 'instance')} onChange={(event) => act.pickInstance(event.target.value)}>
              {machine.instances.map((other) => (
                <option key={other.key} value={other.key}>
                  {other.label}
                </option>
              ))}
            </select>
            <PickerIcon />
          </div>
        ) : (
          <h2 className={s.title} data-code={instance.labelled || undefined}>
            {instance.labelled ? instance.label : 'States'}
          </h2>
        )}
        <span className={s.spacer} />
        {preview && (
          <button type="button" className={s.action} data-tone="accent" data-force={forced(view, 'release')} onClick={() => act.release(instance.key)}>
            Release
          </button>
        )}
      </header>
      <div ref={area} className={s.body}>
        {parentKey !== undefined && (
          <p className={s.note}>
            <LockIcon />
            <span>
              Read-only. This is a child of{' '}
              <button type="button" onClick={() => act.pickInstance(parentKey)}>
                {labelOf(scene, parentKey)}
              </button>
              .
            </span>
          </p>
        )}
        {isUndeclared(entry) && (
          <p className={s.note} data-tone="warn">
            <AlertIcon />
            <span>The machine is in a state that its definition does not declare. The console names the state.</span>
          </p>
        )}
        {noData.length > 0 && (
          <p className={s.note} data-tone="warn">
            <AlertIcon />
            <span>
              <Codes items={noData} /> {noData.length === 1 ? 'has' : 'have'} no data to preview. Visit {noData.length === 1 ? 'it' : 'them'} in
              the app, or add {noData.length === 1 ? 'it' : 'them'} to <code>defineFixtures()</code>.
            </span>
          </p>
        )}
        {machine.nodes.length === 0 ? (
          <p className={s.hint}>This machine has no states to list.</p>
        ) : (
          <div style={{ minHeight: floor }}>
            <ul ref={tree} className={s.tree} role="tree" aria-label={`States of ${instance.label}`}>
              {machine.nodes.map((node) => (
                <TreeNode key={node.id} node={node} depth={0} {...props} />
              ))}
            </ul>
          </div>
        )}
        {children.length > 0 && (
          <div className={s.children}>
            <span>Children</span>
            {children.map((child) => (
              <button key={child.key} type="button" className={s.childButton} onClick={() => act.pickInstance(child.key)}>
                <ChildIcon size={14} />
                {child.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function TreeNode(props: Shared & { entry: Entry; node: StateNode; depth: number }) {
  const { scene, view, act, entry, node, depth } = props;

  if (!isLeaf(node)) {
    const open = !view.collapsed.includes(node.id);

    return (
      <li role="none">
        <button
          type="button"
          role="treeitem"
          className={cn(s.node, s.group)}
          style={{ '--depth': depth }}
          data-row
          aria-expanded={open}
          data-force={forced(view, `group:${node.id}`)}
          onClick={() => act.toggleGroup(node.id)}
        >
          <span className={s.slot}>
            <ChevronIcon size={12} />
          </span>
          <span className={s.key}>{node.key}</span>
        </button>
        {open && (
          <ul className={s.branch} role="group" style={{ '--depth': depth }}>
            {node.children.map((child) => (
              <TreeNode key={child.id} {...props} node={child} depth={depth + 1} />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const status = leafStatus(scene, entry, node.id);
  const preview = scene.previews[entry.instance.key];
  const readOnly = !canPreview(entry.instance);
  const shownLive = status.live && (!preview || status.filled);
  const glyph = status.requested ? 'requested' : shownLive ? 'live' : status.live ? 'live-hidden' : status.filled ? 'filled' : undefined;

  const row = (
    <button
      type="button"
      role="treeitem"
      className={cn(s.node, s.leaf)}
      style={{ '--depth': depth }}
      data-row
      data-leaf={node.id}
      aria-selected={status.requested}
      aria-disabled={readOnly || status.unavailable || undefined}
      data-requested={status.requested || undefined}
      data-filled={(status.filled && !status.live) || undefined}
      data-unavailable={status.unavailable || undefined}
      data-force={forced(view, `leaf:${node.id}`)}
      onClick={() => act.toggleLeaf(node.id)}
    >
      <span className={s.slot}>
        <span className={s.glyph} data-kind={glyph} />
      </span>
      <span className={s.key}>{node.key}</span>
      <span className={s.marks}>
        {status.recorded && (
          <span className={s.mark} data-kind="recorded" data-used={status.uses === 'recorded' || undefined}>
            rec
          </span>
        )}
        {status.fixture && (
          <span className={s.mark} data-kind="fixture" data-used={status.uses === 'fixture' || undefined}>
            fix
          </span>
        )}
      </span>
    </button>
  );

  return (
    <li role="none">
      {status.unavailable ? (
        <Hinted view={view} target={`leaf:${node.id}`} label="No data to preview. Visit this state, or add a fixture." align="end" className={s.rowHost}>
          {row}
        </Hinted>
      ) : (
        row
      )}
    </li>
  );
}

const SOURCES: readonly { source: Source; label: string; missing: string }[] = [
  { source: 'recorded', label: 'Recorded', missing: 'Nothing recorded for this state yet' },
  { source: 'fixture', label: 'Fixture', missing: 'No fixture for this state' },
  { source: 'live', label: 'Live', missing: 'The live context belongs to another state' },
];

function Context({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const available = preview && availableSources(machine, instance, preview);

  return (
    <>
      <header className={s.head} data-tight>
        <h2 className={s.title}>Context</h2>
        <span className={s.spacer} />
        {preview && available ? (
          <div className={s.segments} role="radiogroup" aria-label="Context source" data-index={SOURCES.findIndex(({ source }) => source === preview.source)}>
            {SOURCES.map(({ source, label, missing }) => {
              const enabled = available[source] || preview.source === source;

              const radio = (
                <button
                  type="button"
                  role="radio"
                  aria-checked={preview.source === source}
                  aria-disabled={!enabled || undefined}
                  data-force={forced(view, `source:${source}`)}
                  onClick={enabled ? () => act.setSource(source) : undefined}
                >
                  {label}
                </button>
              );

              return enabled ? (
                <span key={source} className={s.segment}>
                  {radio}
                </span>
              ) : (
                <Hinted key={source} view={view} target={`source:${source}`} label={missing} side="below" className={s.segment}>
                  {radio}
                </Hinted>
              );
            })}
          </div>
        ) : (
          <span className={s.liveLabel}>Live</span>
        )}
        <div className={s.cluster}>
          {(['context', 'json'] as const).map((action) => (
            <CopyButton key={action} action={action} view={view} act={act} />
          ))}
        </div>
      </header>
      <div className={s.contextBody}>
        {fellBack(machine, instance, preview) && (
          <p className={s.note} data-tone="warn">
            <AlertIcon />
            <span>No recording or fixture for this state, so the preview uses the live context.</span>
          </p>
        )}
        <JsonView value={shownContext(machine, instance, preview)} />
      </div>
    </>
  );
}

/** Copy JSON copies the shown instance. Copy context copies the context alone, so a fixture file can take it as it is. */
const COPY: Record<CopyAction, { name: string; copied: string }> = {
  context: { name: 'Copy context', copied: 'Context copied' },
  json: { name: 'Copy JSON', copied: 'JSON copied' },
};

function CopyButton({ action, view, act }: { action: CopyAction; view: View; act: Actions }) {
  const status = view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined;
  const { name, copied } = COPY[action];

  return (
    <Hinted
      view={view}
      target={`copy:${action}`}
      label={status === 'ok' ? copied : status === 'failed' ? 'Copy failed' : name}
      side="below"
      align="end"
      tone={status === 'failed' ? 'danger' : undefined}
      open={status !== undefined}
    >
      <button type="button" className={s.iconButton} data-status={status} data-force={forced(view, `copy:${action}`)} aria-label={name} onClick={() => act.copy(action)}>
        {status === 'ok' ? <CheckIcon /> : status === 'failed' ? <AlertIcon /> : action === 'context' ? <CopyIcon /> : <CopyJsonIcon />}
      </button>
    </Hinted>
  );
}

function JsonView({ value }: { value: Json }) {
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
          <ChevronIcon size={10} />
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

function Events({ scene, view, act, entry }: Shared & { entry: Entry | undefined }) {
  const runs = runsOf(scene.log);

  return (
    <>
      <header className={s.head}>
        <h2 className={s.title}>Blocked events</h2>
        {scene.log.length > 0 && <span className={s.counter}>{scene.log.length}</span>}
        <span className={s.spacer} />
        {scene.log.length > 0 && (
          <button type="button" className={s.action} data-force={forced(view, 'clear')} onClick={act.clearLog}>
            Clear
          </button>
        )}
      </header>
      <div className={s.body}>
        {runs.length === 0 ? (
          <div className={s.blank}>
            <span className={s.emptyMark}>
              <BoltIcon size={20} />
            </span>
            <h3 className={s.emptyTitle}>No blocked events</h3>
            <p>Events that the UI sends during a preview show here.</p>
          </div>
        ) : (
          <ol className={s.events}>
            {runs.map((run, position) => (
              <RunRow key={run.entries.at(-1)?.at} run={run} position={position} scene={scene} view={view} act={act} shownKey={entry?.instance.key} />
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

function RunRow({ run, position, scene, view, act, shownKey }: Shared & { run: Run; position: number; shownKey: string | undefined }) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const count = run.entries.length;
  const open = view.openEntries.includes(position);

  return (
    <li>
      <button
        type="button"
        className={s.entryRow}
        data-row
        aria-expanded={open}
        data-force={forced(view, `entry:${position}`)}
        onClick={() => act.toggleEntry(position)}
      >
        <span className={s.slot}>
          <ChevronIcon size={12} />
        </span>
        <span className={s.eventType}>{newest.type}</span>
        {count > 1 && <span className={s.repeats}>×{count}</span>}
        <span className={s.payload}>{run.payload}</span>
        {newest.instanceKey !== shownKey && <span className={s.from}>{labelOf(scene, newest.instanceKey)}</span>}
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
          <dd data-code>{labelOf(scene, newest.instanceKey)}</dd>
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

function Shortcuts({ scene }: { scene: Scene }) {
  const rows = keyRows(scene);

  return (
    <>
      <header className={s.head}>
        <h2 className={s.title}>Shortcuts</h2>
      </header>
      <div className={s.body}>
        <ul>
          {rows.map(({ where, keys, action }, index) => (
            <Fragment key={`${where} ${action}`}>
              {rows[index - 1]?.where !== where && <li className={s.keyGroup}>{where}</li>}
              <li className={s.shortcut}>
                {action}
                <span className={s.keys}>
                  {keys.map((key) => (
                    <kbd key={key} className={s.keycap}>
                      {key}
                    </kbd>
                  ))}
                </span>
              </li>
            </Fragment>
          ))}
        </ul>
      </div>
    </>
  );
}
