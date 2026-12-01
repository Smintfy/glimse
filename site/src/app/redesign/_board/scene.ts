// The mock model of the redesign board. It has the same parts as the registry of kotick, with made-up data.
// Each candidate reads it through the functions of this file, so that the candidates differ only in how they look.

/** A value of a context or of an event payload. */
export type Json = string | number | boolean | null | Json[] | JsonObject;

export interface JsonObject {
  [key: string]: Json;
}

export type NodeType = 'atomic' | 'compound' | 'parallel' | 'final';

export interface StateNode {
  /** The path from the root, such as `payment.error`. */
  id: string;
  /** The key in the parent, such as `error`. */
  key: string;
  type: NodeType;
  children: StateNode[];
}

export type Source = 'recorded' | 'fixture' | 'live';

/** The contexts that a preview of one leaf can use. */
export interface LeafData {
  recorded?: Json;
  fixture?: Json;
}

export interface Instance {
  /** `${machineId}#${instanceId}` */
  key: string;
  label: string;
  /** The app gave the instance a `debug.label`. The panel shows it also when the machine has one instance. */
  labelled: boolean;
  /** A child actor. The panel lists its states read-only. */
  parentKey?: string;
  /** The leaves that the machine is in. */
  active: string[];
  context: Json;
}

export interface Machine {
  id: string;
  adapter: 'xstate' | 'reducer';
  /** The top-level states are regions that are active together. */
  parallel: boolean;
  nodes: StateNode[];
  /** By leaf id. */
  data: Record<string, LeafData>;
  instances: Instance[];
}

export interface Preview {
  /** The leaves that the user selected, newest first. */
  requested: string[];
  /** The leaves of the other regions, which the preview shows too. */
  filled: string[];
  source: Source;
}

export interface LogEntry {
  instanceKey: string;
  type: string;
  payload: JsonObject;
  /** The state that the UI showed when it sent the event. */
  leaves: string[];
  at: number;
}

export interface Scene {
  pathname: string;
  /** The label of the toggle shortcut, or undefined while the shortcut is off. */
  shortcut: string | undefined;
  apple: boolean;
  machines: Machine[];
  /** By instance key. */
  previews: Record<string, Preview>;
  /** Oldest first. */
  log: LogEntry[];
}

export type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export type Page =
  | { kind: 'machines' }
  | { kind: 'settings' }
  | { kind: 'machine'; machineId: string; instanceKey: string };

export type Tab = 'states' | 'context' | 'events';

export type CopyAction = 'context' | 'json';

export type ForcedState = 'hover' | 'focus' | 'active';

/** What the panel shows. A specimen sets it by hand, and the live demo changes it on each action. */
export interface View {
  open: boolean;
  page: Page;
  corner: Corner;
  /** The ids of the collapsed compound and parallel states. */
  collapsed: readonly string[];
  /** The open rows of the event log, by the position of their run, newest first. */
  openEntries: readonly number[];
  copied?: { action: CopyAction; ok: boolean };
  /**
   * A part in a state that needs the pointer or the keyboard, so that a specimen can show it.
   * The targets are `launcher`, `machine:<id>`, `leaf:<id>`, `group:<id>`, `entry:<position>`, `source:<source>`,
   * `copy:<action>`, `back`, `close`, `settings`, `release`, `release-all`, `clear` and `instance`.
   */
  force?: { state: ForcedState; target: string };
  /** The target whose tooltip shows. */
  tooltip?: string;
  /** For a candidate with tabs. */
  tab?: Tab;
  /** For a candidate with popovers: the id of the open one. */
  popover?: string;
}

/** What the user can do. A specimen gets `noActions`. */
export interface Actions {
  setOpen(open: boolean): void;
  openMachine(machineId: string): void;
  openSettings(): void;
  back(): void;
  pickInstance(instanceKey: string): void;
  cycleMachine(step: 1 | -1): void;
  toggleLeaf(leaf: string): void;
  /** Releases every preview when `instanceKey` is omitted. */
  release(instanceKey?: string): void;
  setSource(source: Source): void;
  toggleGroup(nodeId: string): void;
  toggleEntry(position: number): void;
  clearLog(): void;
  copy(action: CopyAction): void;
  setTab(tab: Tab): void;
  setPopover(popover: string | undefined): void;
  /** For a candidate that the user can drag to a corner. */
  setCorner(corner: Corner): void;
}

export const noActions: Actions = {
  setOpen() {},
  openMachine() {},
  openSettings() {},
  back() {},
  pickInstance() {},
  cycleMachine() {},
  toggleLeaf() {},
  release() {},
  setSource() {},
  toggleGroup() {},
  toggleEntry() {},
  clearLog() {},
  copy() {},
  setTab() {},
  setPopover() {},
  setCorner() {},
};

export interface CandidateProps {
  scene: Scene;
  view: View;
  act: Actions;
  /**
   * `corner` anchors the launcher and the panel in a corner of the stage, as the overlay does on a page.
   * `flow` puts them in the document flow, so that a specimen takes the size of its content.
   */
  layout: 'corner' | 'flow';
}

export function forced(view: View, target: string): ForcedState | undefined {
  return view.force?.target === target ? view.force.state : undefined;
}

export function isLeaf(node: StateNode): boolean {
  return node.type === 'atomic' || node.type === 'final';
}

export function leavesOf(nodes: readonly StateNode[], into: string[] = []): string[] {
  for (const node of nodes) {
    if (isLeaf(node)) into.push(node.id);
    else leavesOf(node.children, into);
  }

  return into;
}

/** In tree order, without the leaves in a collapsed state. */
export function shownLeaves(nodes: readonly StateNode[], collapsed: readonly string[], into: string[] = []): string[] {
  for (const node of nodes) {
    if (isLeaf(node)) into.push(node.id);
    else if (!collapsed.includes(node.id)) shownLeaves(node.children, collapsed, into);
  }

  return into;
}

export interface Entry {
  machine: Machine;
  instance: Instance;
}

export function findMachine(scene: Scene, machineId: string): Machine | undefined {
  return scene.machines.find((machine) => machine.id === machineId);
}

export function findEntry(scene: Scene, instanceKey: string | undefined): Entry | undefined {
  for (const machine of scene.machines) {
    const instance = machine.instances.find((candidate) => candidate.key === instanceKey);

    if (instance) return { machine, instance };
  }

  return undefined;
}

/** The entry of the machine page, or undefined on the other pages. */
export function shownEntry(scene: Scene, view: View): Entry | undefined {
  return view.page.kind === 'machine' ? findEntry(scene, view.page.instanceKey) : undefined;
}

export function labelOf(scene: Scene, instanceKey: string): string {
  return findEntry(scene, instanceKey)?.instance.label ?? instanceKey;
}

export function childrenOf(scene: Scene, instanceKey: string): Instance[] {
  return scene.machines.flatMap((machine) => machine.instances.filter((instance) => instance.parentKey === instanceKey));
}

/** All the instances of the machine are child actors. */
export function isChildOnly(machine: Machine): boolean {
  return machine.instances.every((instance) => instance.parentKey !== undefined);
}

export function canPreview(instance: Instance): boolean {
  return instance.parentKey === undefined;
}

export function isPreviewing(scene: Scene, machine: Machine): boolean {
  return machine.instances.some((instance) => scene.previews[instance.key] !== undefined);
}

export function previewCount(scene: Scene): number {
  return Object.keys(scene.previews).length;
}

/** The states of an XState machine share one context. The context of a reducer machine belongs to its current state. */
export function liveContextFits(machine: Machine, instance: Instance, leaf: string): boolean {
  return machine.adapter === 'xstate' || instance.active.includes(leaf);
}

export function canPreviewLeaf(machine: Machine, instance: Instance, leaf: string): boolean {
  const data = machine.data[leaf];

  return data?.recorded !== undefined || data?.fixture !== undefined || liveContextFits(machine, instance, leaf);
}

export function availableSources(machine: Machine, instance: Instance, preview: Preview): Record<Source, boolean> {
  const leaves = [...preview.requested, ...preview.filled];

  return {
    recorded: preview.requested.some((leaf) => machine.data[leaf]?.recorded !== undefined),
    fixture: leaves.some((leaf) => machine.data[leaf]?.fixture !== undefined),
    live: preview.requested.every((leaf) => liveContextFits(machine, instance, leaf)),
  };
}

/** The first source that has data, in the order that the registry uses. */
export function defaultSource(machine: Machine, instance: Instance, preview: Omit<Preview, 'source'>): Source {
  const available = availableSources(machine, instance, { ...preview, source: 'live' });

  return available.recorded ? 'recorded' : available.fixture ? 'fixture' : 'live';
}

/** The context that the panel shows: the context of the preview, or else the live context. */
export function shownContext(machine: Machine, instance: Instance, preview: Preview | undefined): Json {
  if (!preview || preview.source === 'live') return instance.context;

  for (const leaf of [...preview.requested, ...preview.filled]) {
    const context = machine.data[leaf]?.[preview.source];

    if (context !== undefined) return context;
  }

  return instance.context;
}

/** The preview has no recording and no fixture, so it uses the live context. */
export function fellBack(machine: Machine, instance: Instance, preview: Preview | undefined): boolean {
  if (!preview || preview.source !== 'live') return false;
  const available = availableSources(machine, instance, preview);

  return !available.recorded && !available.fixture;
}

export interface LeafStatus {
  /** The machine is in this leaf. */
  live: boolean;
  /** The user previews this leaf. */
  requested: boolean;
  /** The preview shows this leaf too, because its region needs a state. */
  filled: boolean;
  recorded: boolean;
  fixture: boolean;
  /** A preview of the leaf can get no data, so its row is disabled. */
  unavailable: boolean;
  /** The source that feeds the preview of this leaf. */
  uses: Source | undefined;
}

export function leafStatus(scene: Scene, { machine, instance }: Entry, leaf: string): LeafStatus {
  const preview = scene.previews[instance.key];
  const requested = preview?.requested.includes(leaf) === true;
  const data = machine.data[leaf];

  return {
    live: instance.active.includes(leaf),
    requested,
    filled: preview?.filled.includes(leaf) === true,
    recorded: data?.recorded !== undefined,
    fixture: data?.fixture !== undefined,
    unavailable: !requested && !canPreviewLeaf(machine, instance, leaf),
    uses: requested ? preview?.source : undefined,
  };
}

/** The leaves of a reducer machine that a preview can get no data for. */
export function leavesWithoutData({ machine, instance }: Entry): string[] {
  if (machine.adapter !== 'reducer') return [];

  return leavesOf(machine.nodes).filter((leaf) => !canPreviewLeaf(machine, instance, leaf));
}

/** The reducer machine is in a state that its definition does not declare. */
export function isUndeclared({ machine, instance }: Entry): boolean {
  return machine.adapter === 'reducer' && machine.nodes.length > 0 && instance.active.length === 0;
}

/** The last key of a leaf id: `error` for `payment.error`. */
export function leafKey(leaf: string): string {
  return leaf.slice(leaf.lastIndexOf('.') + 1);
}

/** The state that the instance shows: the previewed leaves, or else the active leaves. */
export function shownLeavesOf(scene: Scene, instance: Instance): string[] {
  const preview = scene.previews[instance.key];

  return preview ? [...preview.requested, ...preview.filled] : instance.active;
}

/** Events that the UI sent one after another, with the same type, payload, instance and state. */
export interface Run {
  /** Newest first. */
  entries: LogEntry[];
  payload: string;
}

/** Newest run first. */
export function runsOf(log: readonly LogEntry[]): Run[] {
  const runs: Run[] = [];

  for (const entry of log) {
    const payload = summarize(entry.payload);
    const run = runs.at(-1);
    const last = run?.entries[0];

    const repeats =
      run !== undefined &&
      last !== undefined &&
      run.payload === payload &&
      last.instanceKey === entry.instanceKey &&
      last.type === entry.type &&
      last.leaves.join() === entry.leaves.join();

    if (repeats) run.entries.unshift(entry);
    else runs.push({ entries: [entry], payload });
  }

  return runs.reverse();
}

export function summarize(payload: JsonObject): string {
  const keys = Object.keys(payload);

  return keys.length === 0 ? '' : `{ ${keys.map((key) => `${key}: ${compact(payload[key])}`).join(', ')} }`;
}

function compact(value: Json): string {
  if (Array.isArray(value)) return `Array(${value.length})`;

  if (value !== null && isObject(value)) return '{…}';

  return JSON.stringify(value);
}

function isObject(value: Json): value is JsonObject {
  return value !== null && !Array.isArray(value) && !isPrimitive(value);
}

function isPrimitive(value: Json): value is string | number | boolean | null {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value);
}

export type ValueKind = 'string' | 'number' | 'boolean' | 'null' | 'undefined' | 'special';

export type Inspected =
  | { kind: 'leaf'; type: ValueKind; text: string }
  | { kind: 'branch'; summary: string; entries: [string, Json][]; more: number };

/** The mock for a value that JSON cannot hold: `special('ƒ retry()')`, `special('undefined')`. */
export function special(text: string): JsonObject {
  return { $special: text };
}

/** Entries shown for each object before "… n more". */
const ENTRY_LIMIT = 100;

export function inspect(value: Json): Inspected {
  if (value === null) return { kind: 'leaf', type: 'null', text: 'null' };

  if (Array.isArray(value)) {
    return branch(
      `Array(${value.length})`,
      value.map((item, index) => [String(index), item]),
    );
  }

  if (isObject(value)) {
    const text = value.$special;

    if (isText(text)) return { kind: 'leaf', type: text === 'undefined' ? 'undefined' : 'special', text };
    const entries = Object.entries(value);

    return branch(entries.length === 0 ? '{}' : '{…}', entries);
  }

  if (isText(value)) return { kind: 'leaf', type: 'string', text: JSON.stringify(value) };

  return { kind: 'leaf', type: value === true || value === false ? 'boolean' : 'number', text: String(value) };
}

function isText(value: Json | undefined): value is string {
  return typeof value === 'string';
}

function branch(summary: string, entries: [string, Json][]): Inspected {
  return {
    kind: 'branch',
    summary: entries.length === 0 && summary.startsWith('Array') ? '[]' : summary,
    entries: entries.slice(0, ENTRY_LIMIT),
    more: Math.max(0, entries.length - ENTRY_LIMIT),
  };
}

/** The JSON that Copy context puts on the clipboard. */
export function toJsonText(value: Json): string {
  return JSON.stringify(value, null, 2);
}

const two = (value: number) => String(value).padStart(2, '0');

/** In UTC, so that the server and the browser render the same text. */
export function formatClock(at: number): string {
  const date = new Date(at);

  return `${two(date.getUTCHours())}:${two(date.getUTCMinutes())}:${two(date.getUTCSeconds())}`;
}

export function formatTime(at: number): string {
  return `${formatClock(at)}.${String(new Date(at).getUTCMilliseconds()).padStart(3, '0')}`;
}

export interface ShortcutRow {
  where: 'Anywhere' | 'Machine list' | 'Machine page' | 'Panel';
  keys: string[];
  action: string;
}

export function shortcutRows(scene: Scene): ShortcutRow[] {
  const ends = scene.apple ? ['⌘↑', '⌘↓'] : ['Home', 'End'];

  const rows: ShortcutRow[] = [
    { where: 'Machine list', keys: ['↑', '↓'], action: 'Previous or next row' },
    { where: 'Machine list', keys: ends, action: 'First or last row' },
    { where: 'Machine page', keys: ['↑', '↓'], action: 'Previous or next state' },
    { where: 'Machine page', keys: ends, action: 'First or last state' },
    { where: 'Machine page', keys: ['Enter'], action: 'Preview or release the state' },
    { where: 'Machine page', keys: ['[', ']'], action: 'Previous or next machine' },
    { where: 'Panel', keys: ['Esc'], action: 'Release all previews' },
  ];

  if (scene.shortcut === undefined) return rows;

  return [{ where: 'Anywhere', keys: [scene.shortcut], action: 'Open or close the panel' }, ...rows];
}

/** Two leaves can be active together when the state that holds both is parallel. */
export function canBeActiveTogether(machine: Machine, first: string, second: string): boolean {
  if (first === second) return false;
  const a = first.split('.');
  const b = second.split('.');
  let shared = 0;

  while (shared < a.length && shared < b.length && a[shared] === b[shared]) shared++;

  if (shared === 0) return machine.parallel;
  const holder = findNode(machine.nodes, a.slice(0, shared).join('.'));

  return holder?.type === 'parallel';
}

export function findNode(nodes: readonly StateNode[], id: string): StateNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const inner = findNode(node.children, id);

    if (inner) return inner;
  }

  return undefined;
}
