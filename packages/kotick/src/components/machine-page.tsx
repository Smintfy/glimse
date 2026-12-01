import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { liveContextFits } from '../core/live-context';
import { useHandleUpdates } from '../hooks/use-handle-updates';
import type { DataAvailability, DataSource, Registry, RegistrySnapshot, StateNodeInfo } from '../types';
import { copyText } from '../utils/clipboard';
import { toJson } from '../utils/format';
import {
  attempt,
  canPreviewLeaf,
  findInstance,
  shownLeaves,
  stateWarnings,
  toggleLeaf,
  type InstanceEntry,
  type MachineGroup,
  type Tab,
} from '../utils/model';
import { isElement, isTyping, moveIndex, moveOf, type Move } from '../utils/shortcut';
import { ContextTab, type CopyAction, type CopyStatus } from './context-tab';
import { EventsTab } from './events-tab';
import { StatesTab } from './states-tab';
import { Tabs } from './tabs';

const EMPTY_DATA: DataAvailability = { recorded: new Set(), fixture: new Set() };

const NO_NODES: StateNodeInfo[] = [];
const NONE_COLLAPSED: ReadonlySet<string> = new Set();

interface MachinePageProps {
  registry: Registry;
  snapshot: RegistrySnapshot;
  groups: readonly MachineGroup[];
  instance: InstanceEntry;
  tab: Tab;
  onTab(tab: Tab): void;
  /** Shows another instance from a Children button. */
  onOpenInstance(instanceKey: string): void;
  onCycleMachine(step: 1 | -1): void;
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

  if (collapse.key !== key) setCollapse({ key, groups: NONE_COLLAPSED });
  const collapsed = collapse.groups;
  const leaves = useMemo(() => shownLeaves(nodes, collapsed), [nodes, collapsed]);
  // Read on every render: the handle's updates re-render the page, the registry snapshot doesn't change for them.
  const active = new Set<string>(attempt(() => handle.getActiveLeaves(), []));
  const liveContext = attempt(() => handle.getContext(), undefined);
  const data = snapshot.data[handle.machineId] || EMPTY_DATA;
  const context = override ? override.context : liveContext;
  const noData = new Set(leaves.filter((leaf) => !canPreviewLeaf(handle, data, leaf)));

  const [cursorState, setCursor] = useState<string>();

  const cursor =
    cursorState !== undefined && leaves.includes(cursorState)
      ? cursorState
      : (override?.requested.find((leaf) => leaves.includes(leaf)) ??
        leaves.find((leaf) => active.has(leaf)) ??
        leaves[0]);

  const baseId = useId();
  const pageRef = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>();
  useEffect(() => {
    if (copyStatus === undefined) return;
    const timer = setTimeout(() => setCopyStatus(undefined), 2000);

    return () => clearTimeout(timer);
  }, [copyStatus]);

  function preview(leaf: string): void {
    if (!canPreview) return;

    // The registry refuses a leaf that can't get data, so a click and Enter on its row do nothing.
    // A click on the previewed leaf still releases it.
    if (override?.requested.includes(leaf) !== true && !canPreviewLeaf(handle, data, leaf)) return;
    const toggle = toggleLeaf(override?.requested, leaf);

    if (toggle.action === 'release') registry.release(key);
    else registry.preview(key, { leaves: toggle.leaves });
  }

  function selectLeaf(leaf: string): void {
    setCursor(leaf);
    preview(leaf);
  }

  function toggleGroup(id: string): void {
    const next = new Set(collapsed);

    if (!next.delete(id)) next.add(id);
    setCollapse({ key, groups: next });
  }

  function moveCursor(move: Move): void {
    if (leaves.length === 0) return;
    const leaf = leaves[moveIndex(cursor === undefined ? -1 : leaves.indexOf(cursor), leaves.length, move)];
    setCursor(leaf);
    // Focus follows at once, before React re-renders the roving tab stop.
    const items = pageRef.current?.querySelectorAll<HTMLElement>('[data-leaf]') ?? [];

    for (const item of items) {
      if (item.dataset.leaf === leaf) {
        item.focus();
        item.scrollIntoView?.({ block: 'nearest' });
      }
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.defaultPrevented) return;
    const { target } = event;

    if (!isElement(target) || isTyping(target)) return;
    // Form controls and buttons keep their own keys: arrows change a select or radio, Enter clicks a button.
    const control = target.closest('select, input, textarea');
    const move = moveOf(event);

    if (move) {
      // The tree takes the arrows only while it shows.
      if (control || tab !== 'states') return;
      event.preventDefault();
      moveCursor(move);

      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) return;

    switch (event.key) {
      case 'Enter':
        if (control || tab !== 'states' || target.closest('button, a, summary')) return;

        if (cursor === undefined) return;
        event.preventDefault();
        preview(cursor);

        return;
      case '[':
      case ']':
        if (control) return;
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
    <div className="page" ref={pageRef} data-instance={key} tabIndex={-1} onKeyDown={onKeyDown}>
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
          onReleaseAll={() => registry.release()}
          onSelectLeaf={selectLeaf}
          onToggleGroup={toggleGroup}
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
            if (override) registry.preview(key, { leaves: [...override.requested], source });
          }}
          onCopy={copy}
        />,
      )}
      {panel(
        'events',
        <EventsTab entries={snapshot.log} instanceKey={key} labelOf={labelOf} onClear={() => registry.clearLog()} />,
      )}
    </div>
  );
}

function childrenOf(groups: readonly MachineGroup[], parentKey: string): InstanceEntry[] {
  return groups.flatMap((group) => group.instances.filter((entry) => entry.handle.parentKey === parentKey));
}
