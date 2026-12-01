'use client';

import { cn } from 'cn';
import { Fragment, useLayoutEffect, useRef, type RefObject } from 'react';
import { ChildIcon } from '@/app/redesign/_board/icons';
import {
  canPreview,
  childrenOf,
  forced,
  isLeaf,
  isUndeclared,
  leafStatus,
  leavesWithoutData,
  shownLeaves,
  type Entry,
  type ForcedState,
  type Source,
  type StateNode,
} from '@/app/redesign/_board/scene';
import { ChevronIcon, LockIcon, WarnIcon } from './icons';
import { Dot, InstanceLabel, Mark, moveFocus, Note, Scroller, type DotKind, type Shared } from './kit';
import { instanceParts, plainLabel } from './model';
import { ReleaseFooter } from './release';
import { Hinted } from './tip';
import s from './dock.module.css';

interface GroupRowProps {
  name: string;
  depth: number;
  open: boolean;
  force?: ForcedState;
  onClick?(): void;
}

export function GroupRow({ name, depth, open, force, onClick }: GroupRowProps) {
  return (
    <button type="button" role="treeitem" className={cn(s.node, s.group)} style={{ '--depth': depth }} aria-expanded={open} data-force={force} onClick={onClick}>
      <span className={s.slot}>
        <ChevronIcon />
      </span>
      <span className={s.key} data-full>
        {name}
      </span>
    </button>
  );
}

interface LeafRowProps {
  name: string;
  depth: number;
  dot?: DotKind;
  recorded?: boolean;
  fixture?: boolean;
  /** The source that feeds the preview of the leaf. Its mark is filled. */
  uses?: Source;
  /** A preview of the leaf can get no data. */
  unavailable?: boolean;
  /** The machine is a child, so no leaf can be previewed. */
  readOnly?: boolean;
  force?: ForcedState;
  /** The scroll area shows this row when the page opens. */
  reveal?: boolean;
  onClick?(): void;
}

/** A leaf has its dot in the column of the chevron of its parent. So its name is under the name of the parent, and no name moves when a dot shows. */
export function LeafRow({ name, depth, dot, recorded = false, fixture = false, uses, unavailable = false, readOnly = false, force, reveal, onClick }: LeafRowProps) {
  const previewed = dot === 'preview';

  return (
    <button
      type="button"
      role="treeitem"
      className={cn(s.node, s.leaf)}
      style={{ '--depth': Math.max(depth - 1, 0) }}
      aria-selected={previewed}
      aria-disabled={readOnly || unavailable || undefined}
      data-preview={previewed || undefined}
      data-unavailable={unavailable || undefined}
      data-reveal={reveal || undefined}
      data-force={force}
      onClick={onClick}
    >
      <span className={s.slot}>
        <Dot kind={dot} />
      </span>
      <span className={s.key} data-full>
        {name}
      </span>
      {dot !== undefined && <span className={s.srOnly}>{previewed ? ', previewed' : dot === 'live' ? ', live' : ', live under the preview'}</span>}
      {(recorded || fixture) && (
        <span className={s.marks}>
          {recorded && <Mark letter="R" used={uses === 'recorded'} />}
          {fixture && <Mark letter="F" used={uses === 'fixture'} />}
        </span>
      )}
    </button>
  );
}

/** The space between the start of the scroll area and its first row. */
const ROW_INSET = 8;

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
    const least = topIn(scroller, target) + target.offsetHeight + ROW_INSET - scroller.clientHeight;

    if (least <= 0) return;
    // The area starts at the edge of a row, so that it does not open on a row that is cut.
    const rows = [...scroller.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    const first = rows.find((row) => topIn(scroller, row) >= least);
    scroller.scrollTop = first ? topIn(scroller, first) : least;
  }, [scrollerRef, instanceKey]);
}

/** The most names that a warning lists. A machine can have a hundred states with no data. */
const NAME_LIMIT = 3;

function Codes({ names }: { names: readonly string[] }) {
  const more = names.length - NAME_LIMIT;

  return (
    <>
      {names.slice(0, NAME_LIMIT).map((name, index) => (
        <Fragment key={name}>
          {index > 0 && ', '}
          <code>{name}</code>
        </Fragment>
      ))}
      {more > 0 && ` and ${more} more`}
    </>
  );
}

export function StatesTab(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];
  const noData = leavesWithoutData(entry);
  const undeclared = isUndeclared(entry);
  const children = childrenOf(scene, instance.key);
  const inView = shownLeaves(machine.nodes, view.collapsed);
  // A specimen that puts the focus on a leaf shows that leaf, as the focus does in a browser.
  const focused = view.force?.state === 'focus' ? inView.find((leaf) => view.force?.target === `leaf:${leaf}`) : undefined;
  const reveal = focused ?? inView.find((leaf) => preview?.requested.includes(leaf)) ?? inView.find((leaf) => instance.active.includes(leaf));
  const scrollerRef = useRef<HTMLDivElement>(null);
  useReveal(scrollerRef, instance.key);

  if (machine.nodes.length === 0) return <p className={s.quiet}>This machine has no states to list.</p>;

  return (
    <>
      <Scroller scrollerRef={scrollerRef}>
        {(instance.parentKey !== undefined || undeclared || noData.length > 0) && (
          <div className={s.notes}>
            {instance.parentKey !== undefined && (
              <Note icon={<LockIcon />}>
                This child of <InstanceLabel {...instanceParts(scene, instance.parentKey)} /> is read-only.
              </Note>
            )}
            {undeclared && (
              <Note tone="warn" icon={<WarnIcon />}>
                The machine is in a state that its definition does not declare. The console names the state.
              </Note>
            )}
            {noData.length > 0 && (
              <Note tone="warn" icon={<WarnIcon />}>
                <Codes names={noData} /> {noData.length === 1 ? 'has' : 'have'} no data to preview. Visit {noData.length === 1 ? 'it' : 'them'} in the
                app, or add {noData.length === 1 ? 'it' : 'them'} to <code>defineFixtures()</code>.
              </Note>
            )}
          </div>
        )}
        <ul className={s.tree} role="tree" aria-label={`States of ${plainLabel(instanceParts(scene, instance.key))}`} onKeyDown={(event) => moveFocus(event, '[role="treeitem"]')}>
          {machine.nodes.map((node) => (
            <TreeNode key={node.id} {...props} node={node} depth={0} reveal={reveal} />
          ))}
        </ul>
        {children.length > 0 && (
          <div className={s.children}>
            <span className={s.childrenTitle}>Children</span>
            {children.map((child) => (
              <button key={child.key} type="button" className={s.row} onClick={() => act.pickInstance(child.key)}>
                <ChildIcon size={14} />
                <InstanceLabel {...instanceParts(scene, child.key)} />
              </button>
            ))}
          </div>
        )}
      </Scroller>
      <ReleaseFooter {...props} />
    </>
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
          <ul role="group">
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
  // A live leaf of a region that the preview leaves alone still shows in the app.
  const shownLive = status.live && (!preview || status.filled);
  const dot = status.requested ? 'preview' : shownLive ? 'live' : status.live ? 'hidden' : undefined;

  const row = (
    <LeafRow
      name={node.key}
      depth={depth}
      dot={dot}
      recorded={status.recorded}
      fixture={status.fixture}
      uses={status.uses}
      unavailable={status.unavailable}
      readOnly={!canPreview(entry.instance)}
      force={forced(view, `leaf:${node.id}`)}
      reveal={props.reveal === node.id}
      onClick={() => act.toggleLeaf(node.id)}
    />
  );

  return (
    <li role="none">
      {status.unavailable ? (
        <Hinted view={view} target={`leaf:${node.id}`} label="No data to preview. Visit this state, or add a fixture." side="above" align="end" className={s.rowHost}>
          {row}
        </Hinted>
      ) : (
        row
      )}
    </li>
  );
}
