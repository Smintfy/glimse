// What the toolbar shows, as functions of the scene and the view. The components only render the results.

import {
  canPreview,
  isUndeclared,
  leafKey,
  leafStatus,
  leavesOf,
  shortcutRows,
  shownLeaves,
  type Entry,
  type Scene,
  type ShortcutRow,
  type View,
} from '@/app/redesign/_board/scene';

export type PopoverId = 'machines' | 'states' | 'context' | 'events' | 'settings';

export const POPOVER_TITLES: Record<PopoverId, string> = {
  machines: 'Machines',
  states: 'States',
  context: 'Context',
  events: 'Blocked events',
  settings: 'Shortcuts',
};

function isPopoverId(value: string): value is PopoverId {
  return Object.hasOwn(POPOVER_TITLES, value);
}

/** The open popover: the one that the view names, or else the one of its page. */
export function shownPopover(view: View, entry: Entry | undefined): PopoverId | undefined {
  if (!view.open) return undefined;

  if (view.popover !== undefined && !isPopoverId(view.popover)) return undefined;
  const ofPage = view.page.kind === 'settings' ? 'settings' : entry ? (view.tab ?? 'states') : 'machines';
  const asked = view.popover ?? ofPage;

  // The states and the context belong to an instance. With no instance, the list shows.
  return entry === undefined && (asked === 'states' || asked === 'context') ? 'machines' : asked;
}

/** What the app shows of one instance, in the words of the state button and of a row of the list. */
export interface Showing {
  mode: 'live' | 'preview' | 'undeclared' | 'none';
  /** The previewed leaf, or the first live leaf in the order of the tree. */
  leaf: string | undefined;
  text: string;
  /** The count of the other leaves that are previewed, or live, at the same time. */
  more: number;
}

export function showingOf(scene: Scene, entry: Entry): Showing {
  const { machine, instance } = entry;
  const preview = scene.previews[instance.key];

  if (preview) {
    const [leaf] = preview.requested;

    return { mode: 'preview', leaf, text: leafKey(leaf), more: preview.requested.length - 1 };
  }

  if (isUndeclared(entry)) return { mode: 'undeclared', leaf: undefined, text: 'Undeclared', more: 0 };
  const leaf = leavesOf(machine.nodes).find((candidate) => instance.active.includes(candidate));

  if (leaf === undefined) return { mode: 'none', leaf: undefined, text: 'No states', more: 0 };

  return { mode: 'live', leaf, text: leafKey(leaf), more: instance.active.length - 1 };
}

export const NOTHING_SHOWN: Showing = { mode: 'none', leaf: undefined, text: 'No state', more: 0 };

/** What a row of the machine list shows: the first previewed instance, or else the first instance. */
export function showingOfMachine(scene: Scene, machine: Entry['machine']): Showing {
  const instance = machine.instances.find((candidate) => scene.previews[candidate.key]) ?? machine.instances.at(0);

  return instance ? showingOf(scene, { machine, instance }) : NOTHING_SHOWN;
}

export interface Steps {
  /** The leaf that Previous previews, or undefined when the button is off. */
  previous: string | undefined;
  next: string | undefined;
}

const NO_STEPS: Steps = { previous: undefined, next: undefined };

/**
 * The leaves that the stepper goes to from the shown leaf, in the order of the tree.
 * It skips a leaf that a preview can get no data for, and a leaf in a collapsed group.
 * It goes around at the ends.
 */
export function stepsOf(scene: Scene, view: View, entry: Entry | undefined): Steps {
  if (!entry || !canPreview(entry.instance)) return NO_STEPS;
  const leaves = shownLeaves(entry.machine.nodes, view.collapsed).filter((leaf) => !leafStatus(scene, entry, leaf).unavailable);
  const preview = scene.previews[entry.instance.key];
  const current = preview ? preview.requested[0] : leaves.find((leaf) => entry.instance.active.includes(leaf));
  // One previewed leaf is the only stop, so a step has no place to go.
  const held = preview?.requested.length === 1 ? current : undefined;

  if (leaves.length === 0 || (leaves.length === 1 && leaves[0] === held)) return NO_STEPS;
  const index = current === undefined ? -1 : leaves.indexOf(current);

  return {
    previous: leaves[index <= 0 ? leaves.length - 1 : index - 1],
    next: leaves[(index + 1) % leaves.length],
  };
}

export interface KeyRow {
  where: string;
  keys: string[];
  action: string;
}

/** The name that this candidate gives to each group of shortcuts. A popover replaces each page of the panel. */
const GROUPS: Record<ShortcutRow['where'], string> = {
  Anywhere: 'Anywhere',
  Panel: 'Toolbar',
  'Machine list': 'Machines',
  'Machine page': 'States',
};

const GROUP_ORDER = ['Anywhere', 'Toolbar', 'Machines', 'States'];

/** The shortcuts of the overlay, with the keys of the stepper. */
export function keyRows(scene: Scene): KeyRow[] {
  const stepper: KeyRow = { where: 'Toolbar', keys: ['←', '→'], action: 'Preview the previous or next state' };

  const rows = shortcutRows(scene).map(
    ({ where, keys, action }): KeyRow => ({ where: GROUPS[where], keys, action: action.replace('the panel', 'the toolbar') }),
  );

  return GROUP_ORDER.flatMap((where) => [...(where === stepper.where ? [stepper] : []), ...rows.filter((row) => row.where === where)]);
}
