import { Fragment, type CSSProperties, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import type { DataAvailability, Override, RegistrySnapshot, StateNodeInfo } from '../types';
import type { InstanceEntry, StateWarnings } from '../utils/model';
import { scrollIntoArea } from '../utils/scale';
import { ChevronIcon, ChildIcon, LockIcon, WarnIcon } from './icons';
import { Dot, InstanceLabel, Note, Scroller, useScrollerRef, type DotState } from './kit';
import { ReleaseFooter } from './release';
import { Tip } from './tip';

interface StatesTabProps {
  instance: InstanceEntry;
  nodes: readonly StateNodeInfo[];
  /** The compound and parallel states whose children the tree hides, by node id. */
  collapsed: ReadonlySet<string>;
  /** The leaves that the machine is in. */
  active: ReadonlySet<string>;
  cursor: string | undefined;
  canPreview: boolean;
  parent: InstanceEntry | undefined;
  childInstances: InstanceEntry[];
  snapshot: RegistrySnapshot;
  data: DataAvailability;
  /** The leaves whose preview can't get data. Their rows are disabled, unless the leaf is previewed. */
  noData: ReadonlySet<string>;
  warnings: StateWarnings;
  onReleaseAll(): void;
  onSelectLeaf(leaf: string): void;
  onToggleGroup(id: string): void;
  onSelectInstance(instanceKey: string): void;
}

export function StatesTab(props: StatesTabProps) {
  const { instance, canPreview, parent, childInstances, warnings } = props;
  const override = props.snapshot.overrides[instance.key];
  const scrollerRef = useScrollerRef();
  useReveal(scrollerRef, instance.key);
  const releasable = Object.keys(props.snapshot.overrides).length > 0;

  // Release all takes its height from the scroll area when the first preview starts. The row that the user clicked stays in view.
  useIsomorphicLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const row = scroller?.querySelector('[role="treeitem"][tabindex="0"]');

    if (releasable && scroller && row) scrollIntoArea(scroller, row);
  }, [releasable]);

  if (props.nodes.length === 0) {
    return (
      <p className="quiet" data-part="hint">
        This machine has no states to list.
      </p>
    );
  }

  return (
    <>
      <Scroller scrollerRef={scrollerRef}>
        {(!canPreview || warnings.undeclared || warnings.noData.length > 0) && (
          <div className="notes">
            {!canPreview && (
              <Note icon={<LockIcon />} part="hint">
                {parent ? (
                  <>
                    This child of <InstanceLabel name={parent.name} ordinal={parent.ordinal} /> is read-only.
                  </>
                ) : (
                  'This child machine is read-only.'
                )}
              </Note>
            )}
            {warnings.undeclared && (
              <Note tone="warn" icon={<WarnIcon />} part="states-warning">
                The machine is in a state that its definition does not declare. The console names the state.
              </Note>
            )}
            {warnings.noData.length > 0 && (
              <Note tone="warn" icon={<WarnIcon />} part="states-warning">
                <Codes names={warnings.noData} /> {warnings.noData.length === 1 ? 'has' : 'have'} no data to preview. Visit{' '}
                {warnings.noData.length === 1 ? 'it' : 'them'} in the app, or add {warnings.noData.length === 1 ? 'it' : 'them'} to{' '}
                <code>defineFixtures()</code>.
              </Note>
            )}
          </div>
        )}
        <StateTree
          nodes={props.nodes}
          label={`States of ${instance.label}`}
          override={override}
          data={props.data}
          noData={props.noData}
          collapsed={props.collapsed}
          active={props.active}
          cursor={props.cursor}
          readOnly={!canPreview}
          onSelect={props.onSelectLeaf}
          onToggle={props.onToggleGroup}
        />
        {childInstances.length > 0 && (
          <div className="children" data-part="children">
            <span className="children-title">Children</span>
            {childInstances.map((child) => (
              <button key={child.key} type="button" className="row" onClick={() => props.onSelectInstance(child.key)}>
                <ChildIcon />
                <InstanceLabel name={child.name} ordinal={child.ordinal} />
              </button>
            ))}
          </div>
        )}
      </Scroller>
      <ReleaseFooter overrides={props.snapshot.overrides} onReleaseAll={props.onReleaseAll} />
    </>
  );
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

/** The space between the start of the scroll area and its first row. */
const ROW_INSET = 8;

/** The distance from the start of the content of the scroll area. The scroll area is the offset parent of its content. */
function topIn(scroller: HTMLElement, row: HTMLElement): number {
  let top = 0;

  for (let node: Element | null = row; node instanceof HTMLElement && node !== scroller; node = node.offsetParent) {
    top += node.offsetTop;
  }

  return top;
}

/**
 * Shows the row that has the tab stop when the tree is longer than the tab: a previewed leaf, or else the live leaf.
 * It sets the scroll position of the area itself, so that the page under the overlay does not scroll.
 */
function useReveal(scrollerRef: RefObject<HTMLDivElement | null>, instanceKey: string): void {
  useIsomorphicLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const target = scroller?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');

    if (!scroller || !target) return;
    const least = topIn(scroller, target) + target.offsetHeight + ROW_INSET - scroller.clientHeight;

    if (least <= 0) return;
    // The area starts at the edge of a row, so that it does not open on a row that is cut.
    const rows = [...scroller.querySelectorAll<HTMLElement>('[data-part="node"], [data-leaf]')];
    const first = rows.find((row) => topIn(scroller, row) >= least);
    scroller.scrollTop = first ? topIn(scroller, first) : least;
  }, [scrollerRef, instanceKey]);
}

interface StateTreeProps {
  nodes: readonly StateNodeInfo[];
  label: string;
  override: Override | undefined;
  data: DataAvailability;
  noData: ReadonlySet<string>;
  collapsed: ReadonlySet<string>;
  active: ReadonlySet<string>;
  cursor: string | undefined;
  readOnly: boolean;
  onSelect(leaf: string): void;
  onToggle(id: string): void;
}

function StateTree(props: StateTreeProps) {
  return (
    <ul role="tree" aria-label={props.label} aria-multiselectable="true" className="tree">
      {props.nodes.map((node) => (
        <TreeNode key={node.id} node={node} depth={0} tree={props} />
      ))}
    </ul>
  );
}

type DepthStyle = CSSProperties & Record<'--depth', number>;

function TreeNode({ node, depth, tree }: { node: StateNodeInfo; depth: number; tree: StateTreeProps }) {
  if (node.type !== 'atomic' && node.type !== 'final') {
    const open = !tree.collapsed.has(node.id);
    const style: DepthStyle = { '--depth': depth };

    return (
      <li role="treeitem" aria-level={depth + 1} aria-expanded={open}>
        <div className="node group" style={style} data-part="node" onClick={() => tree.onToggle(node.id)}>
          <span className="slot">
            <ChevronIcon />
          </span>
          <span className="key" data-part="key" data-full="">
            {node.key}
          </span>
        </div>
        {open && (
          <ul role="group">
            {(node.children ?? []).map((child) => (
              <TreeNode key={child.id} node={child} depth={depth + 1} tree={tree} />
            ))}
          </ul>
        )}
      </li>
    );
  }

  const { override, data, cursor, readOnly, onSelect } = tree;
  const requested = override?.requested.includes(node.id) === true;
  const filled = override?.filled.includes(node.id) === true;
  const live = tree.active.has(node.id);
  // A live leaf of a region that the preview leaves alone still shows in the app.
  const covered = live && override !== undefined && !filled;
  const recorded = data.recorded.has(node.id);
  const fixture = data.fixture.has(node.id);
  const noData = tree.noData.has(node.id);
  const unavailable = noData && !requested;
  const tip = `leaf:${node.id}`;

  const status = [
    requested && 'previewed',
    filled && 'shown in the preview',
    live && (covered ? 'live under the preview' : 'live'),
    recorded && 'recorded context',
    fixture && 'fixture',
    !recorded && !fixture && 'no recorded or fixture context',
    noData && "can't be previewed",
  ].filter(Boolean);

  // A leaf has its dot in the column of the chevron of its parent. So its name is under the name of the parent, and no name moves when a dot shows.
  const style: DepthStyle = { '--depth': Math.max(depth - 1, 0) };

  return (
    <li
      role="treeitem"
      aria-level={depth + 1}
      aria-selected={requested}
      aria-disabled={readOnly || unavailable || undefined}
      tabIndex={cursor === node.id ? 0 : -1}
      className="node leaf host"
      style={style}
      data-leaf={node.id}
      data-filled={filled || undefined}
      data-unavailable={unavailable || undefined}
      data-tip={unavailable ? tip : undefined}
      onClick={() => onSelect(node.id)}
    >
      <span className="slot">
        <Dot state={dotOf({ requested, filled, live, covered })} />
      </span>
      <span className="key" data-part="key" data-full="">
        {node.key}
      </span>
      {(recorded || fixture) && (
        <span className="marks">
          {recorded && <Mark kind="recorded" used={requested && override?.source === 'recorded'} />}
          {fixture && <Mark kind="fixture" used={requested && override?.source === 'fixture'} />}
        </span>
      )}
      {/* Scripts read the data of a leaf from data-kind, so a leaf with no mark says `none` here. */}
      <span className="sr-only" data-part="leaf-status" data-kind={recorded || fixture ? undefined : 'none'}>
        , {status.join(', ')}
      </span>
      {unavailable && <Tip target={tip} label="No data to preview. Visit this state, or add a fixture." side="above" align="end" />}
    </li>
  );
}

interface LeafState {
  requested: boolean;
  filled: boolean;
  live: boolean;
  covered: boolean;
}

/** A leaf that the preview shows from another region, and that the machine is not in, has the dot of the preview and no fill. */
function dotOf({ requested, filled, live, covered }: LeafState): DotState | undefined {
  if (requested || (filled && !live)) return 'preview';

  if (!live) return undefined;

  return covered ? 'hidden' : 'live';
}

const MARKS = { recorded: 'R', fixture: 'F' } as const;

/** The sign of a context that a preview can use: R for a recording, F for a fixture. The mark of the source in use is filled. */
function Mark({ kind, used }: { kind: keyof typeof MARKS; used: boolean }) {
  return (
    // The status of the leaf says the same to a screen reader.
    <span className="mark" data-kind={kind} data-used={used || undefined} aria-hidden="true">
      {MARKS[kind]}
    </span>
  );
}
