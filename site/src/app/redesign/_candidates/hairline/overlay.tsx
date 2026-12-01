'use client';

import { cn } from 'cn';
import { Fragment, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  AlertIcon,
  BackIcon,
  CheckIcon,
  ChevronIcon,
  ChildIcon,
  CloseIcon,
  CopyIcon,
  GearIcon,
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
  isPreviewing,
  isUndeclared,
  labelOf,
  leafStatus,
  leavesOf,
  leavesWithoutData,
  previewCount,
  runsOf,
  shortcutRows,
  shownContext,
  shownEntry,
  type Actions,
  type CandidateProps,
  type CopyAction,
  type Entry,
  type Json,
  type Run,
  type Scene,
  type Source,
  type StateNode,
  type View,
} from '@/app/redesign/_board/scene';
import s from './hairline.module.css';

interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
}

export function HairlineOverlay({ scene, view, act, layout }: CandidateProps) {
  return (
    <div className={s.root} data-layout={layout} data-corner={view.corner}>
      <Launcher scene={scene} view={view} act={act} />
      {view.open && <Panel scene={scene} view={view} act={act} />}
    </div>
  );
}

interface TipProps {
  view: View;
  target: string;
  label: ReactNode;
  keys?: string;
  align?: 'start' | 'center' | 'end';
  side?: 'above' | 'below' | 'left' | 'right';
}

/** A tooltip of the element before it. CSS shows it after the pointer rests on its host. */
function Tip({ view, target, label, keys, align = 'center', side = 'above' }: TipProps) {
  return (
    <span className={s.tip} role="tooltip" data-align={align} data-side={side} data-open={view.tooltip === target || undefined}>
      {label}
      {keys !== undefined && <kbd>{keys}</kbd>}
    </span>
  );
}

function Launcher({ scene, view, act }: Shared) {
  const count = previewCount(scene);
  const label = count === 0 ? 'Kotick' : `Kotick, ${count} preview${count === 1 ? '' : 's'} active`;

  return (
    <div className={s.dock}>
      <button
        type="button"
        className={s.launcher}
        aria-label={label}
        aria-expanded={view.open}
        data-previewing={count > 0 || undefined}
        data-force={forced(view, 'launcher')}
        onClick={() => act.setOpen(!view.open)}
      >
        <SealIcon size={18} />
        {count > 0 && (
          <span key={count} className={s.badge} aria-hidden="true">
            {count}
          </span>
        )}
      </button>
      <Tip
        view={view}
        target="launcher"
        label={view.open ? 'Close' : 'Kotick'}
        keys={scene.shortcut}
        side={view.corner.endsWith('left') ? 'right' : 'left'}
      />
    </div>
  );
}

function Panel(props: Shared) {
  const { scene, view, act } = props;
  const entry = view.page.kind === 'machine' ? shownEntry(scene, view) : undefined;
  const page = view.page.kind === 'settings' ? 'settings' : entry ? 'machine' : 'machines';
  const pageKey = entry ? entry.instance.key : page;
  // The page that the panel opens on comes in with the panel. Only a later page slides in.
  const [shown, setShown] = useState({ key: pageKey, moved: false });

  if (shown.key !== pageKey) setShown({ key: pageKey, moved: true });

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    act.release();
  }

  return (
    <section className={s.panel} aria-label="Kotick" onKeyDown={onKeyDown}>
      <Header {...props} entry={entry} page={page} />
      <div key={pageKey} className={s.page} data-page={page} data-moved={shown.moved || undefined}>
        {page === 'settings' ? <Settings scene={scene} /> : entry ? <MachinePage {...props} entry={entry} /> : <MachineList {...props} />}
      </div>
    </section>
  );
}

function Header({ scene, view, act, entry, page }: Shared & { entry: Entry | undefined; page: 'machines' | 'machine' | 'settings' }) {
  const requested = entry ? (scene.previews[entry.instance.key]?.requested.length ?? 0) : 0;

  return (
    <header className={s.header} data-back={page !== 'machines' || undefined}>
      {page !== 'machines' && (
        <span className={s.tipHost}>
          <button type="button" className={s.iconButton} aria-label="Back" data-force={forced(view, 'back')} onClick={act.back}>
            <BackIcon />
          </button>
          <Tip view={view} target="back" label="Machines" align="start" side="below" />
        </span>
      )}
      {entry ? (
        <h2 className={s.title} data-code>
          {entry.machine.id}
        </h2>
      ) : (
        <h2 className={s.title}>{page === 'settings' ? 'Settings' : 'Machines'}</h2>
      )}
      {page === 'machines' && scene.machines.length > 0 && <span className={s.count}>{scene.machines.length}</span>}
      {requested > 0 && (
        <span className={s.previewPill}>
          Preview
          {requested > 1 && ` · ${requested}`}
        </span>
      )}
      <span className={s.spacer} />
      <span className={s.tipHost}>
        <button type="button" className={s.iconButton} aria-label="Close" data-force={forced(view, 'close')} onClick={() => act.setOpen(false)}>
          <CloseIcon />
        </button>
        <Tip view={view} target="close" label="Close" keys={scene.shortcut} align="end" side="below" />
      </span>
    </header>
  );
}

function MachineList({ scene, view, act }: Shared) {
  const count = previewCount(scene);

  return (
    <>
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
            {scene.machines.map((machine) => {
              const states = leavesOf(machine.nodes).length;

              return (
                <li key={machine.id}>
                  <button
                    type="button"
                    className={s.machineRow}
                    data-force={forced(view, `machine:${machine.id}`)}
                    onClick={() => act.openMachine(machine.id)}
                  >
                    <span className={s.machineName}>{machine.id}</span>
                    {machine.instances.length > 1 && (
                      <span className={s.times}>
                        ×{machine.instances.length}
                        <span className={s.visuallyHidden}> instances</span>
                      </span>
                    )}
                    {isChildOnly(machine) && <span className={s.tag}>child</span>}
                    <span className={s.spacer} />
                    {isPreviewing(scene, machine) && (
                      <span className={s.previewPill} data-size="small">
                        Preview
                      </span>
                    )}
                    <span className={s.meta}>{states === 1 ? '1 state' : `${states} states`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <footer className={s.strip}>
        <span className={s.path} title={scene.pathname}>
          <WindowIcon size={14} />
          <span className={s.pathText}>
            <bdi>{scene.pathname}</bdi>
          </span>
        </span>
        {count > 0 && (
          <span className={s.tipHost}>
            <button type="button" className={s.button} data-force={forced(view, 'release-all')} onClick={() => act.release()}>
              Release all
              <span className={s.buttonCount}>{count}</span>
            </button>
            <Tip view={view} target="release-all" label="Release every preview" keys="Esc" align="end" />
          </span>
        )}
        <span className={s.tipHost}>
          <button type="button" className={s.iconButton} aria-label="Settings" data-force={forced(view, 'settings')} onClick={act.openSettings}>
            <GearIcon />
          </button>
          <Tip view={view} target="settings" label="Settings" align="end" />
        </span>
      </footer>
    </>
  );
}

function MachinePage(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];

  return (
    <>
      <div className={s.body}>
        {machine.instances.length > 1 ? (
          <div className={s.instance}>
            <select aria-label="Instance" value={instance.key} data-force={forced(view, 'instance')} onChange={(event) => act.pickInstance(event.target.value)}>
              {machine.instances.map((other) => (
                <option key={other.key} value={other.key}>
                  {other.label}
                </option>
              ))}
            </select>
            {preview && (
              <span className={s.instanceDot}>
                <span className={s.visuallyHidden}>Previewing</span>
              </span>
            )}
            <PickerIcon />
          </div>
        ) : (
          instance.labelled && <p className={s.instanceLabel}>{instance.label}</p>
        )}
        <States {...props} />
        <Context {...props} />
        <Events {...props} />
      </div>
      <footer className={s.strip}>
        {(['context', 'json'] as const).map((action) => (
          <CopyButton key={action} action={action} view={view} act={act} />
        ))}
      </footer>
    </>
  );
}

const COPY_NAMES: Record<CopyAction, string> = { context: 'Copy context', json: 'Copy JSON' };

function CopyButton({ action, view, act }: { action: CopyAction; view: View; act: Actions }) {
  const status = view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined;

  return (
    <button
      type="button"
      className={s.button}
      data-wide
      data-status={status}
      data-force={forced(view, `copy:${action}`)}
      aria-label={COPY_NAMES[action]}
      onClick={() => act.copy(action)}
    >
      {status === 'ok' ? <CheckIcon size={14} /> : status === 'failed' ? <AlertIcon size={14} /> : <CopyIcon size={14} />}
      {status === 'ok' ? 'Copied' : status === 'failed' ? 'Copy failed' : COPY_NAMES[action]}
    </button>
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

function States(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const noData = leavesWithoutData(entry);
  const children = childrenOf(scene, instance.key);

  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <h3 className={s.sectionTitle}>States</h3>
        <span className={s.spacer} />
        {preview && (
          <button
            type="button"
            className={s.button}
            data-size="small"
            data-tone="accent"
            data-force={forced(view, 'release')}
            onClick={() => act.release(instance.key)}
          >
            Release
          </button>
        )}
      </div>
      {instance.parentKey !== undefined && (
        <p className={s.note}>
          <LockIcon size={14} />
          <span>
            Read-only. This is a child of <code>{labelOf(scene, instance.parentKey)}</code>.
          </span>
        </p>
      )}
      {isUndeclared(entry) && (
        <p className={s.note} data-tone="warn">
          <AlertIcon size={14} />
          <span>The machine is in a state that its definition does not declare. The console names the state.</span>
        </p>
      )}
      {noData.length > 0 && (
        <p className={s.note} data-tone="warn">
          <AlertIcon size={14} />
          <span>
            <Codes items={noData} /> {noData.length === 1 ? 'has' : 'have'} no data to preview. Visit {noData.length === 1 ? 'it' : 'them'} in
            the app, or add {noData.length === 1 ? 'it' : 'them'} to <code>defineFixtures()</code>.
          </span>
        </p>
      )}
      {machine.nodes.length === 0 ? (
        <p className={s.hint}>This machine has no states to list.</p>
      ) : (
        <ul className={s.tree} role="tree" aria-label={`States of ${instance.label}`}>
          {machine.nodes.map((node) => (
            <TreeNode key={node.id} node={node} depth={0} {...props} />
          ))}
        </ul>
      )}
      {children.length > 0 && (
        <div className={s.children}>
          <span>Children</span>
          {children.map((child) => (
            <button key={child.key} type="button" className={s.childButton} onClick={() => act.pickInstance(child.key)}>
              <ChildIcon size={12} />
              {child.label}
            </button>
          ))}
        </div>
      )}
    </section>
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

  const why = status.unavailable ? 'No data to preview. Visit this state, or add a fixture.' : undefined;

  return (
    <li role="none" className={s.tipHost}>
      <button
        type="button"
        role="treeitem"
        className={cn(s.node, s.leaf)}
        style={{ '--depth': depth }}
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
            <span className={s.mark} data-used={status.uses === 'recorded' || undefined} title="Recorded: the app has been in this state">
              R
            </span>
          )}
          {status.fixture && (
            <span className={s.mark} data-used={status.uses === 'fixture' || undefined} title="Fixture from defineFixtures()">
              F
            </span>
          )}
        </span>
      </button>
      {why !== undefined && <Tip view={view} target={`leaf:${node.id}`} label={why} align="end" />}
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
    <section className={s.section}>
      <div className={s.sectionHead}>
        <h3 className={s.sectionTitle}>Context</h3>
        <span className={s.spacer} />
        {preview && available ? (
          <div
            className={s.segments}
            role="radiogroup"
            aria-label="Context source"
            style={{ '--index': SOURCES.findIndex(({ source }) => source === preview.source) }}
          >
            {SOURCES.map(({ source, label, missing }) => {
              const enabled = available[source] || preview.source === source;

              return (
                <span key={source} className={cn(s.segment, s.tipHost)}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={preview.source === source}
                    disabled={!enabled}
                    data-force={forced(view, `source:${source}`)}
                    onClick={() => act.setSource(source)}
                  >
                    {label}
                  </button>
                  {!enabled && <Tip view={view} target={`source:${source}`} label={missing} />}
                </span>
              );
            })}
          </div>
        ) : (
          <span className={s.liveLabel}>Live</span>
        )}
      </div>
      <div className={s.contextBody}>
        {fellBack(machine, instance, preview) && (
          <p className={s.note} data-tone="warn">
            <AlertIcon size={14} />
            <span>No recording or fixture for this state, so the preview uses the live context.</span>
          </p>
        )}
        <JsonView value={shownContext(machine, instance, preview)} />
      </div>
    </section>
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

function Events({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const runs = runsOf(scene.log);

  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <h3 className={s.sectionTitle}>Blocked events</h3>
        {scene.log.length > 0 && <span className={s.count}>{scene.log.length}</span>}
        <span className={s.spacer} />
        {scene.log.length > 0 && (
          <button type="button" className={s.button} data-size="small" data-force={forced(view, 'clear')} onClick={act.clearLog}>
            Clear
          </button>
        )}
      </div>
      {runs.length === 0 ? (
        <p className={s.hint}>Events that the UI sends during a preview show here.</p>
      ) : (
        <ol className={s.events}>
          {runs.map((run, position) => (
            <RunRow key={run.entries.at(-1)?.at} run={run} position={position} scene={scene} view={view} act={act} shownKey={entry.instance.key} />
          ))}
        </ol>
      )}
    </section>
  );
}

function RunRow({ run, position, scene, view, act, shownKey }: Shared & { run: Run; position: number; shownKey: string }) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const count = run.entries.length;
  const open = view.openEntries.includes(position);

  return (
    <li>
      <button
        type="button"
        className={s.entryRow}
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

function Settings({ scene }: { scene: Scene }) {
  const rows = shortcutRows(scene);

  return (
    <div className={s.body}>
      <section className={s.section}>
        <div className={s.sectionHead}>
          <h3 className={s.sectionTitle}>Keyboard shortcuts</h3>
        </div>
        <ul>
          {rows.map(({ where, keys, action }, index) => (
            <Fragment key={`${where} ${action}`}>
              {rows[index - 1]?.where !== where && <li className={s.shortcutGroup}>{where}</li>}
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
      </section>
    </div>
  );
}
