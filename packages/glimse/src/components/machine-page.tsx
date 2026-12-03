import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactNode } from 'react';
import { liveContextFits } from '../core/live-context';
import { useHandleUpdates } from '../hooks/use-handle-updates';
import type { DataAvailability, DataSource, Registry, RegistrySnapshot, StateNodeInfo } from '../types';
import { copyText } from '../utils/clipboard';
import { toJson } from '../utils/format';
import { attempt, canPreviewLeaf, findInstance, shownRows, stateWarnings, toggleLeaf } from '../utils/model';
import type { InstanceEntry, MachineGroup, Tab, TreeRow } from '../utils/model';
import { isElement, isTyping, moveIndex, moveOf } from '../utils/shortcut';
import type { Move } from '../utils/shortcut';
import { ContextTab } from './context-tab';
import type { CopyAction, CopyStatus } from './context-tab';
import { EventsTab } from './events-tab';
import { StatesTab } from './states-tab';
import { Tabs } from './tabs';

const EMPTY_DATA: DataAvailability = { recorded: new Set(), fixture: new Set() };

const NO_NODES: Array<StateNodeInfo> = [];
const NONE_COLLAPSED: ReadonlySet<string> = new Set();

interface MachinePageProps {
  registry: Registry;
  snapshot: RegistrySnapshot;
  groups: ReadonlyArray<MachineGroup>;
  instance: InstanceEntry;
  tab: Tab;
  onTab: (tab: Tab) => void;
  /** Shows another instance from a Children button. */
  onOpenInstance: (instanceKey: string) => void;
  onCycleMachine: (step: 1 | -1) => void;
  onReleaseAll: () => void;
  onClearLog: () => void;
}

export function MachinePage(props: MachinePageProps) {
  const { registry, snapshot, groups, instance, tab } = props;
  const { handle, key } = instance;
  useHandleUpdates(handle);

  const override = snapshot.overrides[key];
  const canPreview = handle.capabilities?.preview === true;
  const nodes = useMemo(() => attempt(() => handle.describe(), NO_NODES), [handle]);
  // Collapsed groups belong to one showing of an instance.
  // Another instance, or the same one shown again, starts with every group open.
  const [collapse, setCollapse] = useState({ key, groups: NONE_COLLAPSED });

  if (collapse.key !== key) {
    setCollapse({ key, groups: NONE_COLLAPSED });
  }

  const collapsed = collapse.groups;
  const rows = useMemo(() => shownRows(nodes, collapsed), [nodes, collapsed]);
  const leaves = useMemo(() => rows.filter((row) => !row.group).map((row) => row.id), [rows]);
  // Read on every render: the handle's updates re-render the page, the registry snapshot doesn't change for them.
  const active = new Set<string>(attempt(() => handle.getActiveLeaves(), []));
  const liveContext = attempt(() => handle.getContext(), undefined);
  const data = snapshot.data[handle.machineId] || EMPTY_DATA;
  const context = override ? override.context : liveContext;
  const noData = new Set(leaves.filter((leaf) => !canPreviewLeaf(handle, data, leaf)));

  const [cursorState, setCursor] = useState<string>();

  // The tab stop of the tree: a leaf, or a state that holds leaves, so the keyboard also reaches a tree whose states are all closed.
  const cursor =
    cursorState !== undefined && rows.some((row) => row.id === cursorState)
      ? cursorState
      : (override?.requested.find((leaf) => leaves.includes(leaf)) ??
        leaves.find((leaf) => active.has(leaf)) ??
        leaves[0] ??
        rows[0]?.id);

  const cursorRow = rows.find((row) => row.id === cursor);

  const baseId = useId();
  const pageRef = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>();
  useEffect(() => {
    if (copyStatus === undefined) {
      return;
    }

    const timer = setTimeout(() => setCopyStatus(undefined), 2000);

    return () => clearTimeout(timer);
  }, [copyStatus]);

  function preview(leaf: string): void {
    if (!canPreview) {
      return;
    }

    // The registry refuses a leaf that can't get data, so a click and Enter on its row do nothing.
    // A click on the previewed leaf still releases it.
    if (override?.requested.includes(leaf) !== true && !canPreviewLeaf(handle, data, leaf)) {
      return;
    }

    const toggle = toggleLeaf(override?.requested, leaf);

    if (toggle.action === 'release') {
      registry.release(key);
    } else {
      registry.preview(key, { leaves: toggle.leaves });
    }
  }

  function selectLeaf(leaf: string): void {
    setCursor(leaf);
    preview(leaf);
  }

  function toggleGroup(id: string): void {
    const next = new Set(collapsed);

    if (!next.delete(id)) {
      next.add(id);
    }

    setCollapse({ key, groups: next });
  }

  // A click on a state moves the tab stop to it, as the click moves focus to it.
  function clickGroup(id: string): void {
    setCursor(id);
    toggleGroup(id);
  }

  function focusRow(id: string): void {
    setCursor(id);
    // Focus follows at once, before React re-renders the roving tab stop.
    const items = pageRef.current?.querySelectorAll<HTMLElement>('[data-leaf], [data-group]') ?? [];

    for (const item of items) {
      if ((item.dataset.leaf ?? item.dataset.group) === id) {
        item.focus();
        // The item of a state also holds its open children. Scroll its own row, which can be out of view while the item covers the area.
        const row = item.dataset.group === undefined ? item : item.querySelector(':scope > [data-part="node"]');
        row?.scrollIntoView?.({ block: 'nearest' });
      }
    }
  }

  function moveCursor(move: Move): void {
    if (rows.length === 0) {
      return;
    }

    focusRow(rows[moveIndex(rows.findIndex((row) => row.id === cursor), rows.length, move)].id);
  }

  /**
   * The keys of a tree: → opens a closed state, and on an open state goes to its first row.
   * ← closes an open state, and on any other row goes to the state that holds the row.
   */
  function stepInto(row: TreeRow, right: boolean): void {
    const open = row.group && !collapsed.has(row.id);

    if (right) {
      const first = rows[rows.indexOf(row) + 1];

      if (!row.group) {
        return;
      }

      if (!open) {
        toggleGroup(row.id);
      } else if (first?.parent === row.id) {
        focusRow(first.id);
      }

      return;
    }

    if (open) {
      toggleGroup(row.id);
    } else if (row.parent !== undefined) {
      focusRow(row.parent);
    }
  }

  // The row with the focus is the tab stop, so a preview that ends under the focus does not move the tab stop away from it.
  function onFocus(event: FocusEvent<HTMLElement>): void {
    const { target } = event;
    const id = target.dataset.leaf ?? target.dataset.group;

    if (id !== undefined) {
      setCursor(id);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.defaultPrevented) {
      return;
    }

    const { target } = event;

    if (!isElement(target) || isTyping(target)) {
      return;
    }

    // Form controls and buttons keep their own keys: arrows change a select or radio, Enter clicks a button.
    const control = target.closest('select, input, textarea');
    const move = moveOf(event);

    if (move) {
      // The tree takes the arrows only while it shows.
      if (control || tab !== 'states') {
        return;
      }

      event.preventDefault();
      moveCursor(move);

      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowLeft':
        if (control || tab !== 'states' || !target.closest('[role="tree"]') || !cursorRow) {
          return;
        }

        event.preventDefault();
        stepInto(cursorRow, event.key === 'ArrowRight');

        return;
      case 'Enter':
        if (control || tab !== 'states' || target.closest('button, a, summary')) {
          return;
        }

        if (!cursorRow) {
          return;
        }

        event.preventDefault();

        if (cursorRow.group) {
          toggleGroup(cursorRow.id);
        } else {
          preview(cursorRow.id);
        }

        return;
      case '[':
      case ']':
        if (control) {
          return;
        }

        event.preventDefault();
        props.onCycleMachine(event.key === ']' ? 1 : -1);

        return;
    }
  }

  const labelOf = (instanceKey: string) => findInstance(groups, instanceKey) ?? { name: instanceKey, ordinal: undefined };

  async function copy(action: CopyAction): Promise<void> {
    const json =
      action === 'context'
        ? toJson(context)
        : toJson({
            machine: handle.machineId,
            instance: instance.label,
            leaves: override ? override.leaves : [...active],
            preview: override ? { requested: override.requested, source: override.source } : null,
            context,
          });

    setCopyStatus({ action, ok: await copyText(json, pageRef.current ?? document.body) });
  }

  const available: Record<DataSource, boolean> = {
    recorded: override?.requested.some((leaf) => data.recorded.has(leaf)) ?? false,
    fixture: override?.leaves.some((leaf) => data.fixture.has(leaf)) ?? false,
    live: override !== undefined && liveContextFits(handle, override),
  };

  const parent = handle.parentKey === undefined ? undefined : findInstance(groups, handle.parentKey);
  const children = childrenOf(groups, key);

  const panel = (of: Tab, content: ReactNode) => (
    // The three tabs stay in the page, so a tab keeps its scroll position and its open rows.
    <div className="tab-body" role="tabpanel" id={`${baseId}-${of}`} aria-labelledby={`${baseId}-${of}-tab`} data-tab={of} hidden={of !== tab}>
      {content}
    </div>
  );

  return (
    // Focusable, so a click on a blank part of the page keeps its keys working.
    <div className="page" ref={pageRef} data-instance={key} tabIndex={-1} onFocus={onFocus} onKeyDown={onKeyDown}>
      <Tabs tab={tab} baseId={baseId} events={snapshot.log.length} onSelect={props.onTab} />
      {panel(
        'states',
        <StatesTab
          instance={instance}
          nodes={nodes}
          collapsed={collapsed}
          active={active}
          cursor={cursor}
          canPreview={canPreview}
          parent={parent}
          childInstances={children}
          onReleaseAll={props.onReleaseAll}
          onSelectLeaf={selectLeaf}
          onToggleGroup={clickGroup}
          onSelectInstance={props.onOpenInstance}
          snapshot={snapshot}
          data={data}
          noData={noData}
          warnings={stateWarnings(handle, nodes, data)}
        />,
      )}
      {panel(
        'context',
        <ContextTab
          context={context}
          override={override}
          available={available}
          copyStatus={copyStatus}
          onSource={(source) => {
            if (override) {
              registry.preview(key, { leaves: [...override.requested], source });
            }
          }}
          onCopy={(action) => void copy(action)}
        />,
      )}
      {panel(
        'events',
        <EventsTab entries={snapshot.log} instanceKey={key} labelOf={labelOf} onClear={props.onClearLog} />,
      )}
    </div>
  );
}

function childrenOf(groups: ReadonlyArray<MachineGroup>, parentKey: string): Array<InstanceEntry> {
  return groups.flatMap((group) => group.instances.filter((entry) => entry.handle.parentKey === parentKey));
}
