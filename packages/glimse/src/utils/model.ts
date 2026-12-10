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
  instances: Array<InstanceEntry>;
  childrenOnly: boolean;
}

/** In the order that each machine id first registered. */
export function groupMachines(handles: ReadonlyArray<MachineHandle>): Array<MachineGroup> {
  const members = new Map<string, Array<MachineHandle>>();

  for (const handle of handles) {
    const group = members.get(handle.machineId);

    if (group) {
      group.push(handle);
    } else {
      members.set(handle.machineId, [handle]);
    }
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

/** The shells of the open toolbar with no pick. A pick starts from one of them. */
type OpenShell = 'toolbar' | 'panel' | 'settings';

/**
 * A pick with no machine yet remembers the shell that it started from, and goes back to it when it ends with no machine.
 * `picked` is a pick that opened a machine. It goes on, and the machines panel shows the picked page.
 */
export type PickShell = `pick:${OpenShell}` | 'picked';

/**
 * What the overlay shows. `tile` is the closed overlay. `toolbar` is the toolbar with no panel.
 * `panel` is the toolbar with the machines panel, on the machine list or on a machine page. `settings` is the toolbar with the settings panel.
 * A pick shows a layer that frames the component of a machine, over the app. A pick with no machine shows the toolbar with no panel.
 * `picked` also shows the machines panel, beside the picked component or at the toolbar. A pick is not stored.
 * A side panel is the machines panel beside the picked component. It shows in `picked`, and stays in `panel` after the pick stops.
 * Its close button goes to `toolbar`.
 */
export type Shell = 'tile' | OpenShell | PickShell;

/** A control of the toolbar that changes what the overlay shows. The shortcut does what the corner button does. */
export type Control = 'corner' | 'machines' | 'settings' | 'pick';

/** How a pick ends when the Pick tool does not end it: Esc, or a click on the layer that hits no machine. */
export type PickEnd = 'escape' | 'miss';

/** The tile shows only the corner button, so it has no pick. Only a pick has a layer that takes Esc and a click on no machine. */
type ShellTable = { tile: Record<Exclude<Control, 'pick'>, Shell> } & Record<OpenShell, Record<Control, Shell>> &
  Record<PickShell, Record<Control | PickEnd, Shell>>;

/**
 * What each control, and each end of a pick, leads to. During a pick, Machines, Settings and the corner button do what they do from the toolbar.
 * With no machine, each end of the pick goes back to the shell that the pick started from.
 * After a machine, the Pick tool and a click on no machine stop the pick and keep the machines panel where it is. Esc also closes the panel.
 * pickToolShell() gives the Pick tool on a side panel.
 */
export const NEXT_SHELL: ShellTable = {
  tile: { corner: 'panel', machines: 'panel', settings: 'settings' },
  toolbar: { corner: 'tile', machines: 'panel', settings: 'settings', pick: 'pick:toolbar' },
  panel: { corner: 'tile', machines: 'toolbar', settings: 'settings', pick: 'pick:panel' },
  settings: { corner: 'tile', machines: 'panel', settings: 'toolbar', pick: 'pick:settings' },
  'pick:toolbar': { corner: 'tile', machines: 'panel', settings: 'settings', pick: 'toolbar', miss: 'toolbar', escape: 'toolbar' },
  'pick:panel': { corner: 'tile', machines: 'panel', settings: 'settings', pick: 'panel', miss: 'panel', escape: 'panel' },
  'pick:settings': { corner: 'tile', machines: 'panel', settings: 'settings', pick: 'settings', miss: 'settings', escape: 'settings' },
  picked: { corner: 'tile', machines: 'panel', settings: 'settings', pick: 'panel', miss: 'panel', escape: 'toolbar' },
};

/**
 * What the Pick tool leads to. `beside` is true while a side panel shows.
 * A pick from the machines panel at the toolbar hides the panel. A side panel stays, so the pick goes on from it, as after a pick of its component.
 */
export function pickToolShell(shell: Exclude<Shell, 'tile'>, beside: boolean): Shell {
  return beside && shell === 'panel' ? 'picked' : NEXT_SHELL[shell].pick;
}

/**
 * Whether the machines panel shows beside the component of the last pick. `anchorKey` is the key of the picked instance.
 * The panel stays there in `picked` and `panel` while it shows the page of that instance.
 * Any other shell or page puts it back at the toolbar, until the next pick of a machine.
 */
export function showsBeside(shell: Shell, page: PanelPage, anchorKey: string): boolean {
  return (shell === 'picked' || shell === 'panel') && page.kind === 'machine' && page.instance.key === anchorKey;
}

export function isPick(shell: Shell): shell is PickShell {
  return shell === 'picked' || shell.startsWith('pick:');
}

/** The overlay has two panels. `machines` shows the machine list and the machine pages. */
export type PanelKind = 'machines' | 'settings';

/** The panel that the shell shows, or undefined when it shows no panel. */
export function panelOf(shell: Shell): PanelKind | undefined {
  if (shell === 'panel' || shell === 'picked') {
    return 'machines';
  }

  return shell === 'settings' ? 'settings' : undefined;
}

/** A machine page shows one of these at a time. */
export type Tab = 'states' | 'context' | 'events';

/** The machines panel shows the machine list or a machine page. The settings panel shows the settings or the keyboard shortcuts. */
export type PanelPage =
  | { kind: 'machines' }
  | { kind: 'machine'; group: MachineGroup; instance: InstanceEntry; tab: Tab }
  | { kind: 'settings' }
  | { kind: 'shortcuts' };

export function findInstance(groups: ReadonlyArray<MachineGroup>, key: string | undefined): InstanceEntry | undefined {
  if (key === undefined) {
    return undefined;
  }

  for (const group of groups) {
    const entry = group.instances.find((instance) => instance.key === key);

    if (entry) {
      return entry;
    }
  }

  return undefined;
}

export type LeafToggle = { action: 'preview'; leaves: Array<string> } | { action: 'release' };

/**
 * A requested leaf is taken out again, and the preview is released when no leaf stays.
 * Another leaf goes first, so it wins over the requested leaves.
 */
export function toggleLeaf(requested: ReadonlyArray<string> | undefined, leaf: string): LeafToggle {
  if (!requested) {
    return { action: 'preview', leaves: [leaf] };
  }

  if (!requested.includes(leaf)) {
    return { action: 'preview', leaves: [leaf, ...requested] };
  }

  const kept = requested.filter((other) => other !== leaf);

  return kept.length === 0 ? { action: 'release' } : { action: 'preview', leaves: kept };
}

/** A row of the state tree: a leaf, or a compound or parallel state that opens and closes. */
export interface TreeRow {
  id: string;
  /** The id of the state that holds the row, if any. */
  parent: string | undefined;
  group: boolean;
}

/** The rows that the keyboard moves through, in tree order, without the rows inside a collapsed state. */
export function shownRows(
  nodes: ReadonlyArray<StateNodeInfo>,
  collapsed: ReadonlySet<string>,
  parent?: string,
  into: Array<TreeRow> = [],
): Array<TreeRow> {
  for (const node of nodes) {
    const group = node.type !== 'atomic' && node.type !== 'final';
    into.push({ id: node.id, parent, group });

    if (group && !collapsed.has(node.id)) {
      shownRows(node.children ?? [], collapsed, node.id, into);
    }
  }

  return into;
}

/** In tree order, without the leaves inside a collapsed compound or parallel state. */
export function shownLeaves(
  nodes: ReadonlyArray<StateNodeInfo>,
  collapsed: ReadonlySet<string>,
  into: Array<string> = [],
): Array<string> {
  for (const node of nodes) {
    if (node.type === 'atomic' || node.type === 'final') {
      into.push(node.id);
    } else if (!collapsed.has(node.id)) {
      shownLeaves(node.children ?? [], collapsed, into);
    }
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
  noData: Array<string>;
}

/**
 * The warnings of the States tab, from data that the panel has already, so the protocol gets no method for them.
 * Only a machine whose states share no context gets them, so an XState machine never shows one.
 */
export function stateWarnings(
  handle: Pick<MachineHandle, 'capabilities' | 'getActiveLeaves'>,
  nodes: ReadonlyArray<StateNodeInfo>,
  data: DataAvailability,
): StateWarnings {
  if (handle.capabilities?.sharedContext !== false || nodes.length === 0) {
    return { undeclared: false, noData: [] };
  }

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
