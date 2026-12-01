'use client';

import { cn } from 'cn';
import { Fragment, useLayoutEffect, useRef, type RefObject } from 'react';
import { ChevronIcon, ChildIcon, PickerIcon } from '@/app/redesign/_board/icons';
import {
  canPreview,
  childrenOf,
  forced,
  isLeaf,
  isUndeclared,
  labelOf,
  leafStatus,
  leavesOf,
  leavesWithoutData,
  type Entry,
  type ForcedState,
  type LeafStatus,
  type Scene,
  type Source,
  type StateNode,
} from '@/app/redesign/_board/scene';
import s from './bench.module.css';
import { TargetIcon } from './icons';
import { Hint, Note, Scroller, type Shared } from './shared';
import { tip } from './tips';

/** The sign of a leaf. The order is the order in which a closed group picks the leaf that it names. */
const GLYPHS = ['requested', 'live', 'live-hidden', 'filled'] as const;

export type GlyphKind = (typeof GLYPHS)[number];

/** Where the machine is, and what a preview shows. */
function glyphOf(status: LeafStatus, previewing: boolean): GlyphKind | undefined {
  if (status.requested) return 'requested';

  if (status.live) return !previewing || status.filled ? 'live' : 'live-hidden';

  return status.filled ? 'filled' : undefined;
}

export function Glyph({ kind }: { kind: GlyphKind | undefined }) {
  return kind === 'requested' ? <TargetIcon className={s.target} /> : <span className={s.glyph} data-kind={kind} />;
}

const MARKS = [
  { mark: 'rec', source: 'recorded', hint: 'Recorded: the app has been in this state' },
  { mark: 'fix', source: 'fixture', hint: 'A fixture from defineFixtures()' },
] as const;

const NO_DATA = 'No data to preview. Visit this state in the app, or add a fixture.';

interface LeafRowProps {
  name: string;
  depth: number;
  glyph?: GlyphKind;
  recorded?: boolean;
  fixture?: boolean;
  /** The source that feeds the preview of this leaf. */
  uses?: Source;
  /** Why a click does nothing: the machine is a child actor, or the leaf has no data. */
  off?: 'read-only' | 'no-data';
  force?: ForcedState;
  /** The target of `view.tooltip` for the tooltip of a leaf with no data. */
  tipId?: string;
  onToggle?(): void;
}

export function LeafRow({ name, depth, glyph, recorded = false, fixture = false, uses, off, force, tipId, onToggle }: LeafRowProps) {
  const has = { recorded, fixture };

  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.row, s.node, s.leaf)}
      style={{ '--depth': depth }}
      data-row
      data-live={glyph === 'live' || glyph === 'live-hidden' || undefined}
      aria-selected={glyph === 'requested'}
      aria-disabled={off !== undefined || undefined}
      data-unavailable={off === 'no-data' || undefined}
      data-force={force}
      {...(off === 'no-data' ? tip(NO_DATA, { id: tipId, side: 'below', align: 'start' }) : undefined)}
      onClick={onToggle}
    >
      <span className={s.slot}>
        <Glyph kind={glyph} />
      </span>
      <span className={s.key}>{name}</span>
      <span className={s.marks}>
        {MARKS.map(
          ({ mark, source, hint }) =>
            has[source] && (
              <span key={mark} className={s.mark} data-used={uses === source || undefined} {...tip(hint, { side: 'below', align: 'end' })}>
                {mark}
              </span>
            ),
        )}
      </span>
    </button>
  );
}

interface Held {
  name: string;
  glyph: GlyphKind;
}

interface GroupRowProps {
  name: string;
  depth: number;
  open: boolean;
  /** The leaf that a closed group names. */
  held?: Held;
  force?: ForcedState;
  onToggle?(): void;
}

export function GroupRow({ name, depth, open, held, force, onToggle }: GroupRowProps) {
  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.row, s.node, s.group)}
      style={{ '--depth': depth }}
      data-row
      aria-expanded={open}
      data-force={force}
      onClick={onToggle}
    >
      <span className={s.slot}>
        <ChevronIcon size={12} />
      </span>
      <span className={s.key}>{name}</span>
      {held && (
        <span className={s.held} data-kind={held.glyph}>
          <Glyph kind={held.glyph} />
          <span>{held.name}</span>
        </span>
      )}
    </button>
  );
}

/** A closed group hides its leaves, so it names one of them: the previewed leaf, or else the leaf that the machine is in. */
function heldBy(scene: Scene, entry: Entry, group: StateNode): Held | undefined {
  const previewing = scene.previews[entry.instance.key] !== undefined;
  let held: Held | undefined;

  for (const leaf of leavesOf(group.children)) {
    const glyph = glyphOf(leafStatus(scene, entry, leaf), previewing);

    if (glyph && (!held || GLYPHS.indexOf(glyph) < GLYPHS.indexOf(held.glyph))) {
      held = { name: leaf.slice(group.id.length + 1), glyph };
    }
  }

  return held;
}

function TreeNode(props: Shared & { entry: Entry; node: StateNode; depth: number }) {
  const { scene, view, act, entry, node, depth } = props;

  if (!isLeaf(node)) {
    const open = !view.collapsed.includes(node.id);

    return (
      <li role="none">
        <GroupRow
          name={node.key}
          depth={depth}
          open={open}
          held={open ? undefined : heldBy(scene, entry, node)}
          force={forced(view, `group:${node.id}`)}
          onToggle={() => act.toggleGroup(node.id)}
        />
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
  const off = !canPreview(entry.instance) ? 'read-only' : status.unavailable ? 'no-data' : undefined;

  return (
    <li role="none">
      <LeafRow
        name={node.key}
        depth={depth}
        glyph={glyphOf(status, scene.previews[entry.instance.key] !== undefined)}
        recorded={status.recorded}
        fixture={status.fixture}
        uses={status.uses}
        off={off}
        force={forced(view, `leaf:${node.id}`)}
        tipId={`leaf:${node.id}`}
        onToggle={off ? undefined : () => act.toggleLeaf(node.id)}
      />
    </li>
  );
}

/** The space between a revealed row and the edge of the column. It is the top padding of the column. */
const REVEAL_PAD = 4;

/**
 * Scrolls the tree when it shows, so that the previewed state, or else the live state, is in view.
 * The scroll stops with a whole row at the top, because a row that the head cuts looks like a defect.
 */
function useReveal(scroller: RefObject<HTMLDivElement | null>): void {
  useLayoutEffect(() => {
    const node = scroller.current;
    const target = node?.querySelector<HTMLElement>('[aria-selected="true"]') ?? node?.querySelector<HTMLElement>('[data-live]');

    if (!node || !target) return;
    const frame = node.getBoundingClientRect();
    const offsetOf = (row: Element) => row.getBoundingClientRect().top - frame.top + node.scrollTop;
    const top = offsetOf(target);
    const bottom = top + target.offsetHeight;

    if (top >= node.scrollTop && bottom <= node.scrollTop + node.clientHeight) return;
    const least = bottom + REVEAL_PAD - node.clientHeight;
    const most = Math.min(top - REVEAL_PAD, node.scrollHeight - node.clientHeight);
    const centered = top - (node.clientHeight - target.offsetHeight) / 2;

    const starts = [...node.querySelectorAll('[data-row]')].flatMap((row) => {
      const start = offsetOf(row) - REVEAL_PAD;

      return start >= least && start <= most ? [start] : [];
    });

    const nearest = (best: number, start: number) => (Math.abs(start - centered) < Math.abs(best - centered) ? start : best);

    node.scrollTop = starts.length > 0 ? starts.reduce(nearest) : Math.min(Math.max(centered, least), most);
  }, [scroller]);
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
  const { scene, act, entry } = props;
  const { machine, instance } = entry;
  const scroller = useRef<HTMLDivElement>(null);
  const noData = leavesWithoutData(entry);
  const children = childrenOf(scene, instance.key);
  const one = noData.length === 1;

  useReveal(scroller);

  return (
    <Scroller ref={scroller}>
      {instance.parentKey !== undefined && (
        <Note tone="lock">
          Read-only. A child of <code>{labelOf(scene, instance.parentKey)}</code>.
        </Note>
      )}
      {isUndeclared(entry) && <Note tone="warn">The machine is in a state that its definition does not declare. The console names it.</Note>}
      {noData.length > 0 && (
        <Note tone="warn">
          <Codes items={noData} /> {one ? 'has' : 'have'} no data to preview. Visit {one ? 'it' : 'them'} in the app, or add{' '}
          {one ? 'it' : 'them'} to <code>defineFixtures()</code>.
        </Note>
      )}
      <ul className={s.rows} role="tree" aria-label={`States of ${instance.label}`}>
        {machine.nodes.map((node) => (
          <TreeNode key={node.id} {...props} node={node} depth={0} />
        ))}
      </ul>
      {children.length > 0 && (
        <div className={s.children}>
          <span>children:</span>
          {children.map((child) => (
            <button key={child.key} type="button" className={s.childLink} onClick={() => act.pickInstance(child.key)}>
              <ChildIcon size={12} />
              {child.label}
            </button>
          ))}
        </div>
      )}
    </Scroller>
  );
}

interface InstancePickerProps {
  instances: readonly { key: string; label: string }[];
  selected: string;
  previewing: boolean;
  force?: ForcedState;
  onPick?(instanceKey: string): void;
}

export function InstancePicker({ instances, selected, previewing, force, onPick }: InstancePickerProps) {
  return (
    <div className={s.picker}>
      <select aria-label="Instance" value={selected} data-force={force} onChange={(event) => onPick?.(event.target.value)}>
        {instances.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      {previewing && (
        <span className={s.pickerDot}>
          <span className={s.visuallyHidden}>Previewing</span>
        </span>
      )}
      <PickerIcon size={12} />
    </div>
  );
}

export function StatesColumn({ scene, view, act, entry }: Shared & { entry: Entry | undefined }) {
  const preview = entry && scene.previews[entry.instance.key];

  return (
    <div className={s.column} data-column="states">
      <div className={s.colHead}>
        <div className={s.colTitle}>
          <h3 className={s.colName}>States</h3>
          <span className={s.spacer} />
          {entry && preview && (
            <button
              type="button"
              className={s.textButton}
              data-tone="amber"
              data-force={forced(view, 'release')}
              {...tip('Release this preview', { id: 'release', side: 'below', align: 'end' })}
              onClick={() => act.release(entry.instance.key)}
            >
              release
            </button>
          )}
        </div>
        {entry && entry.machine.instances.length > 1 ? (
          <InstancePicker
            instances={entry.machine.instances}
            selected={entry.instance.key}
            previewing={preview !== undefined}
            force={forced(view, 'instance')}
            onPick={act.pickInstance}
          />
        ) : (
          entry?.instance.labelled && <p className={s.instanceLabel}>{entry.instance.label}</p>
        )}
      </div>
      {!entry ? (
        <Hint title="Select a machine">Its states show here.</Hint>
      ) : entry.machine.nodes.length === 0 ? (
        <Hint title="No states to list" />
      ) : (
        <States key={entry.instance.key} scene={scene} view={view} act={act} entry={entry} />
      )}
    </div>
  );
}
