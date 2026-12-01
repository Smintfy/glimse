'use client';

import { cn } from 'cn';
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertIcon,
  BackIcon,
  BracesIcon,
  CheckIcon,
  ChevronIcon,
  ChildIcon,
  CopyIcon,
  EyeIcon,
  LockIcon,
  PickerIcon,
  SealIcon,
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
  isUndeclared,
  labelOf,
  leafStatus,
  leavesWithoutData,
  previewCount,
  runsOf,
  shortcutRows,
  shownContext,
  shownLeaves,
  type Actions,
  type CopyAction,
  type Entry,
  type ForcedState,
  type Json,
  type Run,
  type Scene,
  type Source,
  type StateNode,
  type View,
} from '@/app/redesign/_board/scene';
import s from './capsule.module.css';
import { rowReadout, type Latest, type Readout } from './readout';

export interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
  /** The leaf that each instance entered last. A readout names it. */
  latest?: Latest;
}

/** How long the old key of a readout takes to leave. It is the duration of the slide in the style sheet. */
const TICK_MS = 180;

/** Shows `text`. When it changes, the old text goes up and the new text comes from below. */
function Ticker({ text }: { text: string }) {
  const [shown, setShown] = useState<{ text: string; old?: string }>({ text });

  if (shown.text !== text) setShown({ text, old: shown.text });

  useEffect(() => {
    if (shown.old === undefined) return;
    const timer = setTimeout(() => setShown((current) => ({ text: current.text })), TICK_MS);

    return () => clearTimeout(timer);
  }, [shown]);

  return (
    <span className={s.ticker}>
      {shown.old !== undefined && (
        <span key={`old ${shown.old}`} className={s.tickOut} aria-hidden="true">
          {shown.old}
        </span>
      )}
      <span key={shown.text} className={shown.old === undefined ? undefined : s.tickIn}>
        {shown.text}
      </span>
    </span>
  );
}

interface ReadoutProps {
  readout: Readout;
  /** The key changes with a slide. */
  ticking?: boolean;
}

/** The inside of a readout: a sign, the key of a leaf, and the count of the other leaves. */
export function ReadoutView({ readout, ticking = false }: ReadoutProps) {
  switch (readout.kind) {
    case 'live':
    case 'preview':
      return (
        <>
          {readout.kind === 'live' ? <span className={s.dot} /> : <EyeIcon size={14} />}
          <span className={s.key}>{ticking ? <Ticker text={readout.key} /> : readout.key}</span>
          {readout.more > 0 && <span className={s.more}>+{readout.more}</span>}
        </>
      );
    case 'previews':
      return (
        <>
          <EyeIcon size={14} />
          <span className={s.key}>{readout.count === 1 ? '1 preview' : `${readout.count} previews`}</span>
        </>
      );
    case 'undeclared':
      return (
        <>
          <span className={s.dot} data-tone="warn" />
          <span className={s.key}>undeclared</span>
        </>
      );
    case 'stateless':
      return <span className={s.key}>no states</span>;
  }
}

/** The readout of a row of the machine list. A preview has the inverted pill. */
export function RowReadout({ readout }: { readout: Readout }) {
  const inverted = readout.kind === 'preview' || readout.kind === 'previews';

  return (
    <span className={inverted ? s.miniPill : s.readout} data-kind={readout.kind}>
      <ReadoutView readout={readout} />
    </span>
  );
}

/** Scrolls the least distance that puts the marked row in view, with room for the row after it. */
function revealAnchor(scroller: HTMLElement): void {
  const row = scroller.querySelector<HTMLElement>('[data-anchor]');

  if (!row) return;
  const within = scroller.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  const room = Math.max(0, Math.min(40, (within.height - box.height) / 2));

  if (box.bottom + room > within.bottom) scroller.scrollTop += box.bottom + room - within.bottom;
  else if (box.top - room < within.top) scroller.scrollTop -= within.top - box.top + room;
}

/** Scrolls on to the top of the next row, so that a tree that shows scrolled does not start in the middle of a row. */
function alignToRow(scroller: HTMLElement): void {
  if (scroller.scrollTop === 0) return;
  const { top } = scroller.getBoundingClientRect();

  // The marked row is in view, so the first row that starts in view is that row or a row before it.
  for (const row of scroller.querySelectorAll<HTMLElement>('[data-nav]')) {
    const offset = row.getBoundingClientRect().top - top;

    if (offset >= 0) {
      scroller.scrollTop += offset;

      return;
    }
  }
}

/** Between the thumb and the ends of the scroll area. */
const THUMB_INSET = 4;

/** Puts the thumb where the scroll position is, and marks the scroll area as scrolled or as longer than its box. */
function placeThumb(scroller: HTMLElement, thumb: HTMLElement): void {
  // The thumb is in the scroll area. It goes to the top first, so that it adds nothing to the height that is read.
  thumb.style.height = '0';
  thumb.style.transform = 'none';
  const { scrollTop, scrollHeight, clientHeight } = scroller;
  const hidden = scrollHeight - clientHeight;
  const track = clientHeight - 2 * THUMB_INSET;
  const height = Math.max(20, (track * clientHeight) / scrollHeight);

  scroller.toggleAttribute('data-scrolled', scrollTop > 0);
  scroller.toggleAttribute('data-long', hidden > 1);

  if (hidden <= 1) return;
  thumb.style.height = `${height}px`;
  thumb.style.transform = `translateY(${THUMB_INSET + ((track - height) * scrollTop) / hidden}px)`;
}

interface ScrollerProps {
  className: string;
  /** The area keeps the row with `data-anchor` in view when its height changes. */
  anchored?: boolean;
  children: ReactNode;
}

/**
 * A scroll area with its own thumb.
 * The scrollbar of the system takes width from the rows on some systems and none on others, so it is hidden.
 */
export function Scroller({ className, anchored = false, children }: ScrollerProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);

  function update(): void {
    if (scroller.current && thumb.current) placeThumb(scroller.current, thumb.current);
  }

  // A drawer takes its height from the tree. The previewed leaf stays in view while the tree gets shorter.
  useLayoutEffect(() => {
    const element = scroller.current;

    if (!element) return;

    const observer = new ResizeObserver(() => {
      if (anchored) revealAnchor(element);
      update();
    });

    if (anchored) {
      revealAnchor(element);
      alignToRow(element);
    }

    observer.observe(element);

    return () => observer.disconnect();
  }, [anchored]);

  // The content can get longer or shorter with each render.
  useLayoutEffect(update);

  return (
    <div ref={scroller} className={cn(s.scroller, className)} onScroll={update}>
      <span className={s.rail} aria-hidden="true">
        <span ref={thumb} className={s.thumb} />
      </span>
      {children}
    </div>
  );
}

/* ---------- Machine list ---------- */

export function MachineList({ scene, view, act, latest }: Shared) {
  const count = previewCount(scene);

  return (
    <>
      <header className={s.pageHead}>
        <div className={s.titleRow} data-plain>
          <h2 className={s.title}>Machines</h2>
          {scene.machines.length > 0 && <span className={s.count}>{scene.machines.length}</span>}
          <span className={s.path} data-tip={scene.pathname} data-tip-when="clipped">
            <bdi>{scene.pathname}</bdi>
          </span>
        </div>
      </header>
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
        <Scroller className={s.scroll}>
          <ul className={s.list}>
            {scene.machines.map((machine) => (
              <li key={machine.id}>
                <MachineRow
                  name={machine.id}
                  child={isChildOnly(machine)}
                  instances={machine.instances.length}
                  readout={rowReadout(scene, machine, latest)}
                  force={forced(view, `machine:${machine.id}`)}
                  onOpen={() => act.openMachine(machine.id)}
                />
              </li>
            ))}
          </ul>
          {count > 0 && <ReleaseAll count={count} force={forced(view, 'release-all')} onRelease={() => act.release()} />}
        </Scroller>
      )}
    </>
  );
}

interface MachineRowProps {
  name: string;
  child?: boolean;
  instances?: number;
  readout?: Readout;
  force?: ForcedState;
  onOpen?(): void;
}

export function MachineRow({ name, child = false, instances = 1, readout, force, onOpen }: MachineRowProps) {
  return (
    <button type="button" className={s.machineRow} data-nav data-machine={name} data-force={force} onClick={onOpen}>
      <span className={s.machineName} data-tip={name} data-tip-when="clipped">
        {name}
      </span>
      {child && (
        <span className={s.tag} data-tip="A child machine. Its states are read-only.">
          child
        </span>
      )}
      <span className={s.rowEnd}>
        {instances > 1 && <span className={s.instances}>{instances} instances</span>}
        {readout && <RowReadout readout={readout} />}
      </span>
    </button>
  );
}

interface ReleaseAllProps {
  count: number;
  force?: ForcedState;
  onRelease?(): void;
}

export function ReleaseAll({ count, force, onRelease }: ReleaseAllProps) {
  return (
    <button type="button" className={s.releaseAll} data-nav data-force={force} onClick={onRelease}>
      Release all
      <span className={s.count} data-inverted>
        {count}
      </span>
      <kbd className={s.keycap}>Esc</kbd>
    </button>
  );
}

/* ---------- Machine page ---------- */

export function MachinePage(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const previewing = scene.previews[instance.key] !== undefined;

  return (
    <>
      <header className={s.pageHead}>
        <div className={s.titleRow}>
          <BackButton force={forced(view, 'back')} onBack={act.back} />
          <h2 className={s.titleCode} data-tip={machine.id} data-tip-when="clipped">
            {machine.id}
          </h2>
          {machine.instances.length > 1 && (
            <InstancePicker
              instances={machine.instances}
              selected={instance.key}
              previewing={previewing}
              force={forced(view, 'instance')}
              onPick={act.pickInstance}
            />
          )}
        </div>
        {machine.instances.length === 1 && instance.labelled && <p className={s.instanceLabel}>{instance.label}</p>}
      </header>
      <States {...props} />
      <ContextDrawer {...props} />
      <EventsDrawer {...props} />
    </>
  );
}

interface BackButtonProps {
  force?: ForcedState;
  onBack?(): void;
}

export function BackButton({ force, onBack }: BackButtonProps) {
  return (
    <button type="button" className={s.iconButton} aria-label="Back to the machines" data-force={force} data-tip="Machines" data-tip-id="back" onClick={onBack}>
      <BackIcon />
    </button>
  );
}

interface InstancePickerProps {
  instances: readonly { key: string; label: string }[];
  selected: string;
  /** The shown instance has a preview. */
  previewing?: boolean;
  force?: ForcedState;
  onPick?(instanceKey: string): void;
}

export function InstancePicker({ instances, selected, previewing = false, force, onPick }: InstancePickerProps) {
  return (
    <span className={s.picker} data-previewing={previewing || undefined}>
      {previewing && <EyeIcon size={14} />}
      <select
        aria-label={previewing ? 'Instance, with a preview' : 'Instance'}
        value={selected}
        data-force={force}
        onChange={(event) => onPick?.(event.target.value)}
      >
        {instances.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <PickerIcon />
    </span>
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
  const { scene, act, entry, view } = props;
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const noData = leavesWithoutData(entry);
  const children = childrenOf(scene, instance.key);
  const leaves = shownLeaves(machine.nodes, view.collapsed);
  const anchor = leaves.find((leaf) => preview?.requested.includes(leaf)) ?? leaves.find((leaf) => instance.active.includes(leaf));

  return (
    <Scroller className={s.states} anchored>
      {instance.parentKey !== undefined && (
        <p className={s.note}>
          <LockIcon />
          <span>
            Read-only. This is a child of <code>{labelOf(scene, instance.parentKey)}</code>.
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
        <ul className={s.tree} role="tree" aria-label={`States of ${instance.label}`}>
          {machine.nodes.map((node) => (
            <TreeNode key={node.id} {...props} node={node} depth={0} anchor={anchor} />
          ))}
        </ul>
      )}
      {children.length > 0 && (
        <div className={s.children}>
          <span>Children</span>
          {children.map((child) => (
            <button key={child.key} type="button" className={s.childChip} onClick={() => act.pickInstance(child.key)}>
              <ChildIcon size={14} />
              {child.label}
            </button>
          ))}
        </div>
      )}
    </Scroller>
  );
}

function TreeNode(props: Shared & { entry: Entry; node: StateNode; depth: number; anchor: string | undefined }) {
  const { scene, view, act, entry, node, depth, anchor } = props;

  if (!isLeaf(node)) {
    const open = !view.collapsed.includes(node.id);

    return (
      <li role="none">
        <GroupRow name={node.key} depth={depth} open={open} force={forced(view, `group:${node.id}`)} onToggle={() => act.toggleGroup(node.id)} />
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
  const shownLive = status.live && (!preview || status.filled);
  const glyph = status.requested ? 'requested' : shownLive ? 'live' : status.live ? 'hidden' : status.filled ? 'filled' : undefined;

  return (
    <li role="none">
      <LeafRow
        name={node.key}
        depth={depth}
        glyph={glyph}
        recorded={status.recorded}
        fixture={status.fixture}
        uses={status.uses}
        unavailable={status.unavailable}
        readOnly={!canPreview(entry.instance)}
        force={forced(view, `leaf:${node.id}`)}
        anchor={anchor === node.id}
        tipId={`leaf:${node.id}`}
        onToggle={() => act.toggleLeaf(node.id)}
      />
    </li>
  );
}

interface GroupRowProps {
  name: string;
  depth: number;
  open: boolean;
  force?: ForcedState;
  onToggle?(): void;
}

export function GroupRow({ name, depth, open, force, onToggle }: GroupRowProps) {
  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.node, s.group)}
      style={{ '--depth': depth }}
      aria-expanded={open}
      data-nav
      data-force={force}
      onClick={onToggle}
    >
      <span className={s.slot}>
        <ChevronIcon />
      </span>
      <span className={s.leafKey}>{name}</span>
    </button>
  );
}

interface LeafRowProps {
  name: string;
  depth: number;
  /** The sign in the slot. `hidden` is the live leaf under a preview, and `filled` is a leaf that the preview shows too. */
  glyph?: 'live' | 'hidden' | 'requested' | 'filled';
  recorded?: boolean;
  fixture?: boolean;
  /** The source that feeds the preview of this leaf. */
  uses?: Source;
  /** A preview can get no data, so the row is dim and a click does nothing. */
  unavailable?: boolean;
  /** A leaf of a child machine. */
  readOnly?: boolean;
  force?: ForcedState;
  /** The tree scrolls to this row. */
  anchor?: boolean;
  tipId?: string;
  onToggle?(): void;
}

export function LeafRow(props: LeafRowProps) {
  const { name, depth, glyph, recorded = false, fixture = false, uses, unavailable = false, readOnly = false } = props;
  const requested = glyph === 'requested';
  const blocked = readOnly || unavailable;

  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.node, s.leaf)}
      style={{ '--depth': depth }}
      aria-selected={requested}
      aria-disabled={blocked || undefined}
      data-nav
      data-requested={requested || undefined}
      data-unavailable={unavailable || undefined}
      data-anchor={props.anchor || undefined}
      data-force={props.force}
      data-tip={unavailable ? 'No recording and no fixture' : undefined}
      data-tip-align="end"
      data-tip-id={props.tipId}
      onClick={props.onToggle}
    >
      <span className={s.slot}>
        {requested ? <EyeIcon /> : glyph ? <span className={s.glyph} data-kind={glyph} /> : !blocked && <EyeIcon className={s.peek} />}
      </span>
      <span className={s.leafKey}>{name}</span>
      <span className={s.marks}>
        {recorded && (
          <span className={s.mark} data-used={uses === 'recorded' || undefined} data-tip="Recorded: the app has been in this state">
            rec
          </span>
        )}
        {fixture && (
          <span className={s.mark} data-used={uses === 'fixture' || undefined} data-tip="Fixture from defineFixtures()">
            fix
          </span>
        )}
      </span>
    </button>
  );
}

/* ---------- Drawers ---------- */

interface DrawerProps {
  label: string;
  open: boolean;
  /** After the label. It shows also while the drawer is closed. */
  summary?: ReactNode;
  /** At the end of the row, while the drawer is open. */
  actions?: ReactNode;
  onToggle?(): void;
  children?: ReactNode;
}

/** A row at the bottom of the machine page that opens upward. */
export function Drawer({ label, open, summary, actions, onToggle, children }: DrawerProps) {
  const id = useId();

  return (
    <section className={s.drawer} data-open={open}>
      <div className={s.drawerHead}>
        <button type="button" className={s.drawerToggle} aria-label={label} aria-expanded={open} aria-controls={id} onClick={onToggle} />
        <h3 className={s.drawerLabel}>{label}</h3>
        <span className={s.drawerSummary}>{summary}</span>
        <span className={s.drawerEnd}>
          {open && actions}
          <span className={s.drawerChevron}>
            <ChevronIcon />
          </span>
        </span>
      </div>
      <div id={id} className={s.drawerBody} inert={!open}>
        {children}
      </div>
    </section>
  );
}

const SOURCES: readonly { source: Source; label: string; missing: string }[] = [
  { source: 'recorded', label: 'Recorded', missing: 'Nothing recorded for this state yet' },
  { source: 'fixture', label: 'Fixture', missing: 'No fixture for this state' },
  { source: 'live', label: 'Live', missing: 'The live context belongs to another state' },
];

interface SourceControlProps {
  selected: Source;
  available: Record<Source, boolean>;
  forceOf?(source: Source): ForcedState | undefined;
  onPick?(source: Source): void;
}

export function SourceControl({ selected, available, forceOf, onPick }: SourceControlProps) {
  return (
    <span className={s.segments} role="radiogroup" aria-label="Context source">
      {SOURCES.map(({ source, label, missing }) => {
        const enabled = available[source] || selected === source;

        return (
          // A disabled button gets no pointer events, so the tooltip is on this wrapper.
          <span key={source} className={s.segment} data-tip={enabled ? undefined : missing} data-tip-id={`source:${source}`}>
            <button
              type="button"
              role="radio"
              aria-checked={selected === source}
              disabled={!enabled}
              data-force={forceOf?.(source)}
              onClick={() => onPick?.(source)}
            >
              {label}
            </button>
          </span>
        );
      })}
    </span>
  );
}

const COPIES = {
  context: { name: 'Copy context', Icon: CopyIcon },
  json: { name: 'Copy JSON', Icon: BracesIcon },
} as const satisfies Record<CopyAction, { name: string; Icon: typeof CopyIcon }>;

interface CopyButtonProps {
  action: CopyAction;
  status?: 'ok' | 'failed';
  force?: ForcedState;
  onCopy?(): void;
}

export function CopyButton({ action, status, force, onCopy }: CopyButtonProps) {
  const { name, Icon } = COPIES[action];

  return (
    <button
      type="button"
      className={s.iconButton}
      aria-label={name}
      data-status={status}
      data-force={force}
      data-tip={name}
      data-tip-id={`copy:${action}`}
      onClick={onCopy}
    >
      {status === 'ok' ? <CheckIcon /> : status === 'failed' ? <AlertIcon /> : <Icon />}
    </button>
  );
}

const FALLBACK = 'No recording or fixture for this state, so the preview uses the live context.';

function ContextDrawer({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const open = view.tab === 'context';
  const fallback = fellBack(machine, instance, preview);

  return (
    <Drawer
      label="Context"
      open={open}
      onToggle={() => act.setTab(open ? 'states' : 'context')}
      summary={
        preview ? (
          <>
            <SourceControl
              selected={preview.source}
              available={availableSources(machine, instance, preview)}
              forceOf={(source) => forced(view, `source:${source}`)}
              onPick={act.setSource}
            />
            {fallback && !open && (
              <span className={s.warnMark} data-tip={FALLBACK}>
                <AlertIcon />
              </span>
            )}
          </>
        ) : (
          <span className={s.liveLabel}>
            <span className={s.dot} />
            Live
          </span>
        )
      }
      actions={(['context', 'json'] as const).map((action) => (
        <CopyButton
          key={action}
          action={action}
          status={view.copied?.action === action ? (view.copied.ok ? 'ok' : 'failed') : undefined}
          force={forced(view, `copy:${action}`)}
          onCopy={() => act.copy(action)}
        />
      ))}
    >
      {fallback && (
        <p className={s.note} data-tone="warn">
          <AlertIcon />
          <span>{FALLBACK}</span>
        </p>
      )}
      <JsonView value={shownContext(machine, instance, preview)} />
    </Drawer>
  );
}

export function JsonView({ value }: { value: Json }) {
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

function EventsDrawer({ scene, view, act, entry }: Shared & { entry: Entry }) {
  const runs = runsOf(scene.log);
  const count = scene.log.length;
  const open = view.tab === 'events';
  // The count moves when an event comes, and not when the page shows.
  const [first] = useState(count);

  return (
    <Drawer
      label="Blocked events"
      open={open}
      onToggle={() => act.setTab(open ? 'states' : 'events')}
      summary={
        // A new key starts the animation again. An empty log shows no count.
        count > 0 && (
          <span key={count} className={s.count} data-inverted={previewCount(scene) > 0 || undefined} data-bump={count !== first || undefined}>
            {count}
          </span>
        )
      }
      actions={
        count > 0 && (
          <button type="button" className={s.textButton} data-force={forced(view, 'clear')} onClick={act.clearLog}>
            Clear
          </button>
        )
      }
    >
      {runs.length === 0 ? (
        <p className={s.hint}>Events that the UI sends during a preview show here.</p>
      ) : (
        <Scroller className={s.events}>
          <ol className={s.eventList}>
            {runs.map((run, position) => (
              <li key={run.entries.at(-1)?.at} className={s.eventItem}>
                <RunRow
                  run={run}
                  open={view.openEntries.includes(position)}
                  from={run.entries[0].instanceKey === entry.instance.key ? undefined : labelOf(scene, run.entries[0].instanceKey)}
                  instance={labelOf(scene, run.entries[0].instanceKey)}
                  force={forced(view, `entry:${position}`)}
                  onToggle={() => act.toggleEntry(position)}
                />
              </li>
            ))}
          </ol>
        </Scroller>
      )}
    </Drawer>
  );
}

interface RunRowProps {
  run: Run;
  open: boolean;
  /** The label of the instance that sent the events, when it is not the instance of the page. */
  from?: string;
  instance: string;
  force?: ForcedState;
  onToggle?(): void;
}

export function RunRow({ run, open, from, instance, force, onToggle }: RunRowProps) {
  const [newest] = run.entries;
  const oldest = run.entries.at(-1) ?? newest;
  const count = run.entries.length;

  return (
    <>
      <button type="button" className={s.entry} aria-expanded={open} data-force={force} onClick={onToggle}>
        <span className={s.slot}>
          <ChevronIcon />
        </span>
        <span className={s.eventType}>{newest.type}</span>
        {count > 1 && <span className={s.repeats}>×{count}</span>}
        <span className={s.payload}>{run.payload}</span>
        {from !== undefined && <span className={s.from}>{from}</span>}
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
    </>
  );
}

/* ---------- Settings ---------- */

export function Settings({ scene, view, act }: Shared) {
  const rows = shortcutRows(scene);

  return (
    <>
      <header className={s.pageHead}>
        <div className={s.titleRow}>
          <BackButton force={forced(view, 'back')} onBack={act.back} />
          <h2 className={s.title}>Settings</h2>
        </div>
      </header>
      <Scroller className={s.settings}>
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
      </Scroller>
    </>
  );
}
