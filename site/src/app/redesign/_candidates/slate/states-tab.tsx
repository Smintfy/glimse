'use client';

import { cn } from 'cn';
import { Fragment, useLayoutEffect, useRef, type RefObject } from 'react';
import { AlertIcon, ChevronIcon, ChildIcon } from '@/app/redesign/_board/icons';
import {
  canPreview,
  childrenOf,
  forced,
  isLeaf,
  isUndeclared,
  leafStatus,
  leavesOf,
  leavesWithoutData,
  shownLeaves,
  type Entry,
  type ForcedState,
  type Source,
  type StateNode,
} from '@/app/redesign/_board/scene';
import { Glyph, Mark, moveFocus, Note, Scroller, Tip, type GlyphKind, type Shared } from './kit';
import s from './slate.module.css';

interface GroupRowProps {
  name: string;
  depth: number;
  open: boolean;
  force?: ForcedState;
  onClick?(): void;
}

export function GroupRow({ name, depth, open, force, onClick }: GroupRowProps) {
  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.node, s.group)}
      style={{ '--depth': depth }}
      aria-expanded={open}
      data-force={force}
      onClick={onClick}
    >
      <span className={s.slot}>
        <ChevronIcon size={12} />
      </span>
      <span className={s.key}>{name}</span>
    </button>
  );
}

interface LeafRowProps {
  name: string;
  depth: number;
  glyph?: GlyphKind;
  recorded?: boolean;
  fixture?: boolean;
  /** The source that feeds the preview of the leaf. Its mark has the color of the preview. */
  uses?: Source;
  /** A preview of the leaf can get no data. */
  unavailable?: boolean;
  /** The machine is a child, so no leaf can be previewed. */
  readOnly?: boolean;
  force?: ForcedState;
  /** The scroll area shows this row when the page opens. */
  reveal?: boolean;
  /** Shows the tooltip without a pointer. */
  tip?: boolean;
  onClick?(): void;
}

export function LeafRow(props: LeafRowProps) {
  const { name, depth, glyph, recorded = false, fixture = false, uses, unavailable = false, readOnly = false } = props;
  const requested = glyph === 'requested';
  const hint = unavailable ? 'No data' : readOnly ? undefined : requested ? 'Release' : 'Preview';

  return (
    <li role="none" className={s.tipHost}>
      <button
        type="button"
        role="treeitem"
        className={cn(s.node, s.leaf)}
        style={{ '--depth': depth }}
        aria-selected={requested}
        aria-disabled={readOnly || unavailable || undefined}
        data-requested={requested || undefined}
        data-shown={(glyph !== undefined && glyph !== 'live-hidden') || undefined}
        data-unavailable={unavailable || undefined}
        data-reveal={props.reveal || undefined}
        data-force={props.force}
        onClick={props.onClick}
      >
        <span className={s.slot}>
          <Glyph kind={glyph} />
        </span>
        <span className={s.key}>{name}</span>
        {hint !== undefined && (
          <span className={s.hint} data-always={unavailable || undefined} aria-hidden={!unavailable}>
            {hint}
          </span>
        )}
        {(recorded || fixture) && (
          <span className={s.marks}>
            {recorded && <Mark kind="recorded" used={uses === 'recorded'} />}
            {fixture && <Mark kind="fixture" used={uses === 'fixture'} />}
          </span>
        )}
      </button>
      {unavailable && <Tip label="No data to preview. Visit this state, or add a fixture." align="end" open={props.tip} />}
    </li>
  );
}

/** The two marks of a row, in words. */
export function Legend() {
  return (
    <div className={s.legend}>
      <span className={s.legendEdge} />
      <span className={s.legendItem}>
        <Mark kind="recorded" />
        recorded
      </span>
      <span className={s.legendItem}>
        <Mark kind="fixture" />
        fixture
      </span>
    </div>
  );
}

/** The space that the legend covers at the end of the scroll area. */
const LEGEND_HEIGHT = 32;

/** The space between the start of the scroll area and its first row. */
const ROW_INSET = 6;

/** The distance from the start of the content of the scroll area. The scroll area is the offset parent of its content. */
function topIn(scroller: HTMLElement, row: HTMLElement): number {
  let top = 0;

  for (let node: Element | null = row; node instanceof HTMLElement && node !== scroller; node = node.offsetParent) top += node.offsetTop;

  return top;
}

/**
 * Shows the state that the app shows when the tree is longer than the tab.
 * It sets the scroll position of the area itself, so that the page under the overlay does not scroll.
 */
function useReveal(scrollerRef: RefObject<HTMLDivElement | null>, instanceKey: string): void {
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const target = scroller?.querySelector<HTMLElement>('[data-reveal]');

    if (!scroller || !target) return;
    const least = topIn(scroller, target) + target.offsetHeight - (scroller.clientHeight - LEGEND_HEIGHT);

    if (least <= 0) return;
    // The area starts at the edge of a row, so that it does not open on a row that is cut.
    const rows = [...scroller.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    const first = rows.find((row) => topIn(scroller, row) - ROW_INSET >= least);
    scroller.scrollTop = first ? topIn(scroller, first) - ROW_INSET : least;
  }, [scrollerRef, instanceKey]);
}

function Codes({ names }: { names: readonly string[] }) {
  return names.map((name, index) => (
    <Fragment key={name}>
      {index > 0 && ', '}
      <code>{name}</code>
    </Fragment>
  ));
}

export function StatesTab(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const noData = leavesWithoutData(entry);
  const undeclared = isUndeclared(entry);
  const children = childrenOf(scene, instance.key);
  const marked = leavesOf(machine.nodes).some((leaf) => machine.data[leaf]?.recorded !== undefined || machine.data[leaf]?.fixture !== undefined);
  const inView = shownLeaves(machine.nodes, view.collapsed);
  const reveal = inView.find((leaf) => preview?.requested.includes(leaf)) ?? inView.find((leaf) => instance.active.includes(leaf));
  const scrollerRef = useRef<HTMLDivElement>(null);
  useReveal(scrollerRef, instance.key);

  if (machine.nodes.length === 0) return <p className={s.quiet}>This machine has no states to list.</p>;

  return (
    <Scroller scrollerRef={scrollerRef} className={s.statesScroller}>
      {(undeclared || noData.length > 0) && (
        <div className={s.notes}>
          {undeclared && (
            <Note tone="warn" icon={<AlertIcon />}>
              The machine is in a state that its definition does not declare. The console names the state.
            </Note>
          )}
          {noData.length > 0 && (
            <Note tone="warn" icon={<AlertIcon />}>
              <Codes names={noData} /> {noData.length === 1 ? 'has' : 'have'} no data to preview. Visit {noData.length === 1 ? 'it' : 'them'} in the
              app, or add {noData.length === 1 ? 'it' : 'them'} to <code>defineFixtures()</code>.
            </Note>
          )}
        </div>
      )}
      <div className={s.states}>
        <ul className={s.tree} role="tree" aria-label={`States of ${instance.label}`} onKeyDown={(event) => moveFocus(event, '[role="treeitem"]')}>
          {machine.nodes.map((node) => (
            <TreeNode key={node.id} {...props} node={node} depth={0} reveal={reveal} />
          ))}
        </ul>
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
      {marked && <Legend />}
    </Scroller>
  );
}

function TreeNode(props: Shared & { entry: Entry; node: StateNode; depth: number; reveal: string | undefined }) {
  const { scene, view, act, entry, node, depth } = props;

  if (!isLeaf(node)) {
    const open = !view.collapsed.includes(node.id);

    return (
      <li role="none">
        <GroupRow name={node.key} depth={depth} open={open} force={forced(view, `group:${node.id}`)} onClick={() => act.toggleGroup(node.id)} />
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
  const glyph = status.requested ? 'requested' : shownLive ? 'live' : status.live ? 'live-hidden' : status.filled ? 'filled' : undefined;

  return (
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
      reveal={props.reveal === node.id}
      tip={view.tooltip === `leaf:${node.id}`}
      onClick={() => act.toggleLeaf(node.id)}
    />
  );
}
