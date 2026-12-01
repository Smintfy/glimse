import { liveContextFits } from '../core/live-context';
import { toInstanceKey } from '../core/registry';
import type { DataAvailability, MachineHandle, StateNodeInfo } from '../types';

export interface InstanceEntry {
  key: string;
  handle: MachineHandle;
  /** The label that the app gave, or else the id of the machine. */
  name: string;
  /** The place among the instances of the machine. Undefined when the machine has one instance, which needs no number. */
  ordinal: number | undefined;
  /** The name and the number as plain text, such as `toast 2`, for a place that takes only text. */
  label: string;
}

export interface MachineGroup {
  machineId: string;
  instances: InstanceEntry[];
  childrenOnly: boolean;
}

/** In the order that each machine id first registered. */
export function groupMachines(handles: readonly MachineHandle[]): MachineGroup[] {
  const members = new Map<string, MachineHandle[]>();

  for (const handle of handles) {
    const group = members.get(handle.machineId);

    if (group) group.push(handle);
    else members.set(handle.machineId, [handle]);
  }

  return [...members].map(([machineId, group]) => ({
    machineId,
    instances: group.map((handle, index) => entryOf(handle, group.length > 1 ? index + 1 : undefined)),
    childrenOnly: group.every((handle) => handle.parentKey !== undefined),
  }));
}

function entryOf(handle: MachineHandle, ordinal: number | undefined): InstanceEntry {
  const name = handle.label ?? handle.machineId;

  return {
    key: toInstanceKey(handle.machineId, handle.instanceId),
    handle,
    name,
    ordinal,
    label: ordinal === undefined ? name : `${name} ${ordinal}`,
  };
}

/**
 * What the overlay shows. `tile` is the closed overlay. `toolbar` is the toolbar with no panel.
 * `panel` is the toolbar with the panel on the machine list or on a machine page. `settings` is the panel on the settings page.
 */
export type Shell = 'tile' | 'toolbar' | 'panel' | 'settings';

/** A control of the toolbar that changes what the overlay shows. The shortcut does what the corner button does. */
export type Control = 'corner' | 'machines' | 'settings';

/** What a click on each control leads to. The tile shows only the corner button. */
export const NEXT_SHELL: Record<Shell, Record<Control, Shell>> = {
  tile: { corner: 'panel', machines: 'panel', settings: 'settings' },
  toolbar: { corner: 'tile', machines: 'panel', settings: 'settings' },
  panel: { corner: 'tile', machines: 'toolbar', settings: 'settings' },
  settings: { corner: 'tile', machines: 'panel', settings: 'toolbar' },
};

export function showsPanel(shell: Shell): boolean {
  return shell === 'panel' || shell === 'settings';
}

/** A machine page shows one of these at a time. */
export type Tab = 'states' | 'context' | 'events';

export type PanelPage =
  | { kind: 'machines' }
  | { kind: 'settings' }
  | { kind: 'machine'; group: MachineGroup; instance: InstanceEntry; tab: Tab };

export function findInstance(groups: readonly MachineGroup[], key: string | undefined): InstanceEntry | undefined {
  if (key === undefined) return undefined;

  for (const group of groups) {
    const entry = group.instances.find((instance) => instance.key === key);

    if (entry) return entry;
  }

  return undefined;
}

export type LeafToggle = { action: 'preview'; leaves: string[] } | { action: 'release' };

/**
 * A requested leaf is taken out again, and the preview is released when no leaf stays.
 * Another leaf goes first, so it wins over the requested leaves.
 */
export function toggleLeaf(requested: readonly string[] | undefined, leaf: string): LeafToggle {
  if (!requested) return { action: 'preview', leaves: [leaf] };

  if (!requested.includes(leaf)) return { action: 'preview', leaves: [leaf, ...requested] };
  const kept = requested.filter((other) => other !== leaf);

  return kept.length === 0 ? { action: 'release' } : { action: 'preview', leaves: kept };
}

/** In tree order, without the leaves inside a collapsed compound or parallel state. */
export function shownLeaves(
  nodes: readonly StateNodeInfo[],
  collapsed: ReadonlySet<string>,
  into: string[] = [],
): string[] {
  for (const node of nodes) {
    if (node.type === 'atomic' || node.type === 'final') into.push(node.id);
    else if (!collapsed.has(node.id)) shownLeaves(node.children ?? [], collapsed, into);
  }

  return into;
}

/**
 * Whether a preview of the leaf can get data: a recording, a fixture, or a live context that fits the leaf.
 * The registry refuses a preview of any other leaf, so the panel disables its row.
 */
export function canPreviewLeaf(
  handle: Pick<MachineHandle, 'capabilities' | 'getActiveLeaves'>,
  data: DataAvailability,
  leaf: string,
): boolean {
  return (
    data.recorded.has(leaf) || data.fixture.has(leaf) || liveContextFits(handle, { requested: [leaf], filled: [] })
  );
}

const NONE_COLLAPSED: ReadonlySet<string> = new Set();

export interface StateWarnings {
  /** The machine is in a state that its definition does not declare. */
  undeclared: boolean;
  /** The leaves that a preview can get no data for. */
  noData: string[];
}

/**
 * The warnings of the States tab, from data that the panel has already, so the protocol gets no method for them.
 * Only a machine whose states share no context gets them, so an XState machine never shows one.
 */
export function stateWarnings(
  handle: Pick<MachineHandle, 'capabilities' | 'getActiveLeaves'>,
  nodes: readonly StateNodeInfo[],
  data: DataAvailability,
): StateWarnings {
  if (handle.capabilities?.sharedContext !== false || nodes.length === 0) return { undeclared: false, noData: [] };

  return {
    undeclared: attempt(() => handle.getActiveLeaves(), []).length === 0,
    noData: shownLeaves(nodes, NONE_COLLAPSED).filter((leaf) => !canPreviewLeaf(handle, data, leaf)),
  };
}

/** The adapter can throw, and the panel must keep rendering. */
export function attempt<T>(read: () => T, fallback: T): T {
  try {
    return read();
  } catch {
    return fallback;
  }
}
