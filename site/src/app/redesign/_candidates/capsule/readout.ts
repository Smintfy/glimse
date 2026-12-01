// What the pill says about a machine: the state that the app shows for it.

import {
  isUndeclared,
  leafKey,
  previewCount,
  shownEntry,
  shownLeavesOf,
  type Entry,
  type Machine,
  type Preview,
  type Scene,
  type View,
} from '@/app/redesign/_board/scene';

export type Readout =
  /** The machine is in `key`, and in `more` other leaves. */
  | { kind: 'live'; key: string; more: number }
  /** The user previews `key`, and `more` other leaves. */
  | { kind: 'preview'; key: string; more: number }
  /** More than one preview is on, or the preview is on a different instance. */
  | { kind: 'previews'; count: number }
  /** A reducer machine in a state that its definition does not declare. */
  | { kind: 'undeclared' }
  | { kind: 'stateless' };

/** The instance that the pill names. */
export function namedEntry(scene: Scene, view: View): Entry | undefined {
  const shown = shownEntry(scene, view);

  if (shown) return shown;

  for (const machine of scene.machines) {
    const instance = machine.instances.find((candidate) => scene.previews[candidate.key] !== undefined);

    if (instance) return { machine, instance };
  }

  const machine = scene.machines.at(0);
  const instance = machine?.instances.at(0);

  return machine && instance ? { machine, instance } : undefined;
}

function previewOf(preview: Preview): Readout {
  return { kind: 'preview', key: leafKey(preview.requested[0]), more: preview.requested.length - 1 };
}

/** For each instance, by its key: the active leaf that the instance entered last. */
export type Latest = ReadonlyMap<string, string>;

export interface Seen {
  /** For each instance, by its key: its active leaves, joined. */
  active: ReadonlyMap<string, string>;
  latest: Latest;
}

/**
 * A machine with parallel regions is in more than one leaf, and a readout has room for one.
 * The first leaf does not change when a different region changes. So the readout names the leaf that changed.
 * Returns `seen` itself when no instance changed.
 */
export function trackLatest(scene: Scene, seen: Seen | undefined): Seen {
  const active = new Map<string, string>();
  const latest = new Map<string, string>();
  let changed = seen === undefined;

  for (const machine of scene.machines) {
    for (const instance of machine.instances) {
      const joined = instance.active.join();
      const before = seen?.active.get(instance.key);
      const kept = seen?.latest.get(instance.key);
      const entered = before === undefined ? undefined : instance.active.find((leaf) => !before.split(',').includes(leaf));
      const named = entered ?? (kept !== undefined && instance.active.includes(kept) ? kept : instance.active.at(0));

      active.set(instance.key, joined);

      if (named !== undefined) latest.set(instance.key, named);
      changed ||= before !== joined;
    }
  }

  return seen && !changed && seen.active.size === active.size ? seen : { active, latest };
}

function liveOf(scene: Scene, entry: Entry, latest: Latest | undefined): Readout {
  if (isUndeclared(entry)) return { kind: 'undeclared' };
  const leaves = shownLeavesOf(scene, entry.instance);
  const named = latest?.get(entry.instance.key);

  if (leaves.length === 0) return { kind: 'stateless' };

  return { kind: 'live', key: leafKey(named !== undefined && leaves.includes(named) ? named : leaves[0]), more: leaves.length - 1 };
}

/**
 * The release button of the pill releases every preview.
 * So the pill names a leaf only when that leaf is the one preview.
 */
export function pillReadout(scene: Scene, entry: Entry, latest?: Latest): Readout {
  const count = previewCount(scene);
  const preview = scene.previews[entry.instance.key];

  if (count === 1 && preview) return previewOf(preview);

  if (count > 0) return { kind: 'previews', count };

  return liveOf(scene, entry, latest);
}

/** Undefined for a machine with more than one instance and no preview, because its instances can be in different states. */
export function rowReadout(scene: Scene, machine: Machine, latest?: Latest): Readout | undefined {
  const previews = machine.instances.flatMap((instance) => scene.previews[instance.key] ?? []);

  if (previews.length === 1) return previewOf(previews[0]);

  if (previews.length > 1) return { kind: 'previews', count: previews.length };
  const instance = machine.instances.at(0);

  return instance && machine.instances.length === 1 ? liveOf(scene, { machine, instance }, latest) : undefined;
}

/** For a screen reader. */
export function describe(readout: Readout): string {
  switch (readout.kind) {
    case 'live':
      return readout.more > 0 ? `in ${readout.key} and ${readout.more} more` : `in ${readout.key}`;
    case 'preview':
      return readout.more > 0 ? `previewing ${readout.key} and ${readout.more} more` : `previewing ${readout.key}`;
    case 'previews':
      return `${readout.count} preview${readout.count === 1 ? '' : 's'} active`;
    case 'undeclared':
      return 'in an undeclared state';
    case 'stateless':
      return 'no states';
  }
}
