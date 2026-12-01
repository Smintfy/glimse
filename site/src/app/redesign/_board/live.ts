'use client';

// The store of the live demo. It does to the mock scene what the registry of kotick does to a page.

import { useEffect, useMemo, useReducer } from 'react';
import {
  canBeActiveTogether,
  canPreview,
  canPreviewLeaf,
  availableSources,
  defaultSource,
  findEntry,
  findMachine,
  shownContext,
  shownEntry,
  shownLeavesOf,
  toJsonText,
  type Actions,
  type CopyAction,
  type Corner,
  type Machine,
  type Preview,
  type Scene,
  type Source,
  type Tab,
  type View,
} from '@/app/redesign/_board/scene';

export interface Live {
  scene: Scene;
  view: View;
}

/** The first charge of the demo app fails and the next one passes, and so on. */
interface Store extends Live {
  charges: number;
}

type Change =
  | { type: 'open'; open: boolean }
  | { type: 'machine'; machineId: string }
  | { type: 'settings' }
  | { type: 'back' }
  | { type: 'instance'; instanceKey: string }
  | { type: 'cycle'; step: 1 | -1 }
  | { type: 'leaf'; leaf: string }
  | { type: 'release'; instanceKey: string | undefined }
  | { type: 'source'; source: Source }
  | { type: 'group'; nodeId: string }
  | { type: 'entry'; position: number }
  | { type: 'clear' }
  | { type: 'copied'; action: CopyAction; ok: boolean }
  | { type: 'copy-done' }
  | { type: 'tab'; tab: Tab }
  | { type: 'popover'; popover: string | undefined }
  | { type: 'corner'; corner: Corner }
  | { type: 'send'; instanceKey: string; event: string; at: number }
  | { type: 'reset'; live: Live };

/** The transitions of the demo app: the event, the leaves that the machine can leave, and the leaf that it enters. */
const transitions = [
  { event: 'PAY', from: ['payment.idle', 'payment.editing.complete'], to: 'payment.processing' },
  { event: 'RETRY', from: ['payment.error'], to: 'payment.processing' },
  { event: 'DECLINE', from: ['payment.processing'], to: 'payment.error' },
  { event: 'APPROVE', from: ['payment.processing'], to: 'payment.success' },
  { event: 'START_OVER', from: ['payment.success', 'payment.error'], to: 'payment.idle' },
  { event: 'SHIP_STANDARD', from: ['shipping.express', 'shipping.pickup'], to: 'shipping.standard' },
  { event: 'SHIP_EXPRESS', from: ['shipping.standard', 'shipping.pickup'], to: 'shipping.express' },
  { event: 'SHIP_PICKUP', from: ['shipping.standard', 'shipping.express'], to: 'shipping.pickup' },
  { event: 'REMOVE_ITEMS', from: ['cart.filled'], to: 'cart.empty' },
  { event: 'RESTORE_ITEMS', from: ['cart.empty'], to: 'cart.filled' },
];

function toggleIn<Item>(items: readonly Item[], item: Item): Item[] {
  return items.includes(item) ? items.filter((other) => other !== item) : [...items, item];
}

function withoutPreview(scene: Scene, instanceKey: string | undefined): Scene {
  if (instanceKey === undefined) return { ...scene, previews: {} };
  const previews = { ...scene.previews };
  delete previews[instanceKey];

  return { ...scene, previews };
}

function replaceMachine(scene: Scene, machine: Machine): Scene {
  return { ...scene, machines: scene.machines.map((other) => (other.id === machine.id ? machine : other)) };
}

function previewLeaf(scene: Scene, view: View, leaf: string): Scene {
  const entry = shownEntry(scene, view);

  if (!entry || !canPreview(entry.instance)) return scene;
  const { machine, instance } = entry;
  const current = scene.previews[instance.key];

  if (current?.requested.includes(leaf)) {
    const kept = current.requested.filter((other) => other !== leaf);

    if (kept.length === 0) return withoutPreview(scene, instance.key);

    return withRequested(scene, entry.machine, instance.key, kept, current.source);
  }

  if (!canPreviewLeaf(machine, instance, leaf)) return scene;
  const requested = [leaf];

  for (const other of current?.requested ?? []) {
    if (requested.every((kept) => canBeActiveTogether(machine, kept, other))) requested.push(other);
  }

  return withRequested(scene, machine, instance.key, requested, current?.source);
}

function withRequested(scene: Scene, machine: Machine, instanceKey: string, requested: string[], source: Source | undefined): Scene {
  const instance = machine.instances.find((candidate) => candidate.key === instanceKey);

  if (!instance) return scene;

  const filled = instance.active.filter(
    (active) => !requested.includes(active) && requested.every((leaf) => canBeActiveTogether(machine, leaf, active)),
  );

  const target = { requested, filled };
  const available = availableSources(machine, instance, { ...target, source: 'live' });
  const kept = source !== undefined && available[source] ? source : defaultSource(machine, instance, target);
  const preview: Preview = { ...target, source: kept };

  return { ...scene, previews: { ...scene.previews, [instanceKey]: preview } };
}

function send(scene: Scene, instanceKey: string, event: string, at: number): Scene {
  const entry = findEntry(scene, instanceKey);

  if (!entry) return scene;
  const { machine, instance } = entry;

  if (scene.previews[instanceKey]) {
    const blocked = { instanceKey, type: event, payload: {}, leaves: shownLeavesOf(scene, instance), at };

    return { ...scene, log: [...scene.log, blocked] };
  }

  const transition = transitions.find((candidate) => candidate.event === event && instance.active.some((leaf) => candidate.from.includes(leaf)));

  if (!transition) return scene;
  const { from, to } = transition;
  const active = instance.active.map((leaf) => (from.includes(leaf) ? to : leaf));
  // The registry records the context of each state that the app visits.
  const data = { ...machine.data, [to]: { ...machine.data[to], recorded: instance.context } };

  return replaceMachine(scene, {
    ...machine,
    data,
    instances: machine.instances.map((other) => (other.key === instanceKey ? { ...other, active } : other)),
  });
}

function reduce(store: Store, change: Change): Store {
  const next = reduceLive(store, change);
  const charged = change.type === 'send' && (change.event === 'DECLINE' || change.event === 'APPROVE');

  return { ...next, charges: change.type === 'reset' ? 0 : store.charges + (charged ? 1 : 0) };
}

function reduceLive(live: Live, change: Change): Live {
  const { scene, view } = live;

  switch (change.type) {
    case 'open':
      return { scene, view: { ...view, open: change.open, popover: undefined, page: view.page.kind === 'settings' ? { kind: 'machines' } : view.page } };
    case 'machine': {
      const machine = findMachine(scene, change.machineId);

      if (!machine) return live;
      const page = { kind: 'machine', machineId: machine.id, instanceKey: machine.instances[0].key } as const;

      return { scene, view: { ...view, page, collapsed: [], popover: undefined } };
    }

    case 'settings':
      return { scene, view: { ...view, page: { kind: 'settings' }, popover: undefined } };
    case 'back':
      return { scene, view: { ...view, page: { kind: 'machines' }, popover: undefined } };
    case 'instance': {
      const entry = findEntry(scene, change.instanceKey);

      if (!entry) return live;
      const page = { kind: 'machine', machineId: entry.machine.id, instanceKey: entry.instance.key } as const;

      return { scene, view: { ...view, page, collapsed: [] } };
    }

    case 'cycle': {
      if (view.page.kind !== 'machine' || scene.machines.length < 2) return live;
      const { machineId } = view.page;
      const index = scene.machines.findIndex((machine) => machine.id === machineId);
      const next = scene.machines[(index + change.step + scene.machines.length) % scene.machines.length];

      return reduceLive(live, { type: 'machine', machineId: next.id });
    }

    case 'leaf':
      return { scene: previewLeaf(scene, view, change.leaf), view };
    case 'release':
      return { scene: withoutPreview(scene, change.instanceKey), view };
    case 'source': {
      const entry = shownEntry(scene, view);
      const preview = entry && scene.previews[entry.instance.key];

      if (!entry || !preview || !availableSources(entry.machine, entry.instance, preview)[change.source]) return live;

      return { scene: { ...scene, previews: { ...scene.previews, [entry.instance.key]: { ...preview, source: change.source } } }, view };
    }

    case 'group':
      return { scene, view: { ...view, collapsed: toggleIn(view.collapsed, change.nodeId) } };
    case 'entry':
      return { scene, view: { ...view, openEntries: toggleIn(view.openEntries, change.position) } };
    case 'clear':
      return { scene: { ...scene, log: [] }, view: { ...view, openEntries: [] } };
    case 'copied':
      return { scene, view: { ...view, copied: { action: change.action, ok: change.ok } } };
    case 'copy-done':
      return { scene, view: { ...view, copied: undefined } };
    case 'tab':
      return { scene, view: { ...view, tab: change.tab } };
    case 'popover':
      return { scene, view: { ...view, popover: change.popover } };
    case 'corner':
      return { scene, view: { ...view, corner: change.corner } };
    case 'send':
      return { scene: send(scene, change.instanceKey, change.event, change.at), view };
    case 'reset':
      return change.live;
  }
}

export interface LiveStore extends Live {
  act: Actions;
  /** The demo app sends an event to an instance. */
  send(instanceKey: string, event: string): void;
  setCorner(corner: Corner): void;
  reset(): void;
}

/** How long the status of a copy action shows, as in the overlay. */
const COPY_STATUS_MS = 2000;

/** How long the demo app stays in payment.processing before the charge fails or passes. */
const CHARGE_MS = 1400;

export function useLive(initial: Live): LiveStore {
  const [store, change] = useReducer(reduce, { ...initial, charges: 0 });
  const { scene, view } = store;

  useEffect(() => {
    if (view.copied === undefined) return;
    const timer = setTimeout(() => change({ type: 'copy-done' }), COPY_STATUS_MS);

    return () => clearTimeout(timer);
  }, [view.copied]);

  const charging = scene.machines.flatMap((machine) =>
    machine.instances.filter((instance) => instance.active.includes('payment.processing') && !scene.previews[instance.key]),
  )[0]?.key;

  const outcome = store.charges % 2 === 0 ? 'DECLINE' : 'APPROVE';

  useEffect(() => {
    if (charging === undefined) return;

    const timer = setTimeout(() => change({ type: 'send', instanceKey: charging, event: outcome, at: Date.now() }), CHARGE_MS);

    return () => clearTimeout(timer);
  }, [charging, outcome]);

  const act = useMemo<Actions>(
    () => ({
      setOpen: (open) => change({ type: 'open', open }),
      openMachine: (machineId) => change({ type: 'machine', machineId }),
      openSettings: () => change({ type: 'settings' }),
      back: () => change({ type: 'back' }),
      pickInstance: (instanceKey) => change({ type: 'instance', instanceKey }),
      cycleMachine: (step) => change({ type: 'cycle', step }),
      toggleLeaf: (leaf) => change({ type: 'leaf', leaf }),
      release: (instanceKey) => change({ type: 'release', instanceKey }),
      setSource: (source) => change({ type: 'source', source }),
      toggleGroup: (nodeId) => change({ type: 'group', nodeId }),
      toggleEntry: (position) => change({ type: 'entry', position }),
      clearLog: () => change({ type: 'clear' }),
      copy: (action) => change({ type: 'copied', action, ok: true }),
      setTab: (tab) => change({ type: 'tab', tab }),
      setPopover: (popover) => change({ type: 'popover', popover }),
      setCorner: (corner) => change({ type: 'corner', corner }),
    }),
    [],
  );

  // The copy action reads the scene of this render, so it is not in the memo above.
  function copy(action: CopyAction): void {
    const entry = shownEntry(scene, view);

    if (!entry) return;
    const preview = scene.previews[entry.instance.key];
    const context = shownContext(entry.machine, entry.instance, preview);

    const text =
      action === 'context'
        ? toJsonText(context)
        : toJsonText({
            machine: entry.machine.id,
            instance: entry.instance.label,
            leaves: shownLeavesOf(scene, entry.instance),
            preview: preview ? { requested: preview.requested, source: preview.source } : null,
            context,
          });

    navigator.clipboard.writeText(text).then(
      () => change({ type: 'copied', action, ok: true }),
      () => change({ type: 'copied', action, ok: false }),
    );
  }

  return {
    scene,
    view,
    act: { ...act, copy },
    send: (instanceKey, event) => change({ type: 'send', instanceKey, event, at: Date.now() }),
    setCorner: (corner) => change({ type: 'corner', corner }),
    reset: () => change({ type: 'reset', live: initial }),
  };
}
