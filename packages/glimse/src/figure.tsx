'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createActor } from 'xstate';
import type { AnyActorRef, AnyStateMachine } from 'xstate';
import { useHost } from './components/glimse';
import { Overlay } from './components/overlay';
import { nextInstanceId } from './core/instance-id';
import { createRegistry, toInstanceKey } from './core/registry';
import { createInstance } from './reducer/dev-hook';
import { RegistryScope } from './shared-hooks/registry-scope';
import type { MachineEvent, ReducerMachine } from './reducer/machine';
import type { DataSource, FixtureSet, Position, Registry } from './types';
import type { PickPlace } from './utils/beside';
import type { Tab } from './utils/model';
import type { Settings, SettingsStore } from './utils/settings';
import { isMachineActor } from './xstate/actor';
import { createHandle, inspect } from './xstate/handle';
import { resolveMachineId } from './xstate/identity';

/**
 * The page that the figure shows. It is the overlay's PanelPage, with ids in place of the registry's objects.
 * `tile` starts the overlay closed.
 */
export type FigurePage =
  | { kind: 'tile' }
  | { kind: 'machines' }
  | { kind: 'settings' }
  | { kind: 'machine'; machineId: string; tab?: Tab; preview?: { leaves: Array<string>; source?: DataSource } };

export interface GlimseFigureProps {
  /** Each XState machine gets one running actor, in its initial state. */
  machines?: ReadonlyArray<AnyStateMachine>;
  /** Each reducer machine gets one instance, in the state that `figureReducer()` gives it. */
  reducers?: ReadonlyArray<FigureReducer>;
  fixtures?: ReadonlyArray<FixtureSet>;
  page: FigurePage;
  position?: Position;
  /** Unset opens a pick beside the component, as `beside` does. */
  pick?: PickPlace;
  portalTarget: Element | ShadowRoot;
  /** An app for the figure. Its glimse hooks register in the registry of the figure, so the panel previews it. */
  children?: ReactNode;
}

/** A machine that the figure registered. */
interface StartedMachine {
  machineId: string;
  key: string;
  stop(): void;
}

/** A reducer machine and the state of its instance. Make it with `figureReducer()`. */
export interface FigureReducer {
  start(registry: Registry): StartedMachine;
}

/**
 * The real panel, open on one page, for the docs.
 * It has its own registry, so it shows only its own machines and the machines of its children.
 * It reads and writes no storage.
 * It reads `machines`, `reducers`, `fixtures`, `page` and `pick` when it mounts. Give it a new `key` to show others.
 * It does not stop clicks or keys. The page around it must make it read-only, for example with `inert`.
 */
export function GlimseFigure(props: GlimseFigureProps): ReactNode {
  const [scene] = useState(() => createScene(props));
  useEffect(() => scene.start(), [scene]);
  const host = useHost(props.portalTarget);

  return (
    <RegistryScope.Provider value={scene.registry}>
      {props.children}
      {host &&
        createPortal(
          <Overlay
            registry={scene.registry}
            host={host}
            settings={scene.settings}
            defaultSubpage={props.page.kind === 'settings' ? 'settings' : undefined}
            defaultTab={props.page.kind === 'machine' ? props.page.tab : undefined}
            defaultOpen={props.page.kind !== 'tile'}
            shortcut={false}
            position={props.position}
          />,
          host.container,
        )}
    </RegistryScope.Provider>
  );
}

/**
 * A reducer machine for `reducers`, with the state of its instance.
 * The figure sends no events, so the instance stays in this state.
 */
export function figureReducer<State extends object, Event extends MachineEvent, Key extends keyof State, Input>(
  machine: ReducerMachine<State, Event, Key, Input>,
  state: NoInfer<State>,
): FigureReducer {
  return {
    // In the order of useMachineReducer(): the publish, the registration, then the recording.
    // The registry drops a recording for a key that it doesn't hold.
    start(registry) {
      const instanceId = nextInstanceId();
      const key = toInstanceKey(machine.id, instanceId);
      const { handle, publish } = createInstance(machine, instanceId, undefined);
      publish(state);
      const stop = registry.register(handle);
      registry.record(key, [String(state[machine.discriminant])], state);

      return { machineId: machine.id, key, stop };
    },
  };
}

function createScene({ machines = [], reducers = [], fixtures, page, pick }: GlimseFigureProps) {
  const registry = createRegistry({ recordings: 'memory', fixtures });
  // A figure of the docs keeps the dark theme, whatever the theme of the visitor's system.
  const seed: Settings = { pick, theme: 'dark', machine: page.kind === 'machine' ? page.machineId : undefined };

  // A change stays in the overlay's state only.
  const settings: SettingsStore = { read: () => seed, write: () => {} };

  function start(): () => void {
    const started = [
      ...machines.map((machine) => startMachine(registry, machine)),
      ...reducers.map((reducer) => reducer.start(registry)),
    ];

    if (page.kind === 'machine' && page.preview) {
      const shown = started.find((entry) => entry.machineId === page.machineId);

      if (shown) {
        registry.preview(shown.key, page.preview);
      }
    }

    return () => {
      for (const entry of started) {
        entry.stop();
      }
    };
  }

  return { registry, settings, start };
}

/** Starts an actor of the machine and registers it as the hooks do, but in the figure's registry. */
function startMachine(registry: Registry, machine: AnyStateMachine): StartedMachine {
  // An actor ref rather than XState's Actor, whose private _error keeps it from narrowing to a MachineActor.
  const actor: AnyActorRef = createActor(machine).start();

  if (!isMachineActor(actor)) {
    throw new Error('[glimse] GlimseFigure takes only machines.');
  }

  const identity = { machineId: resolveMachineId(machine), instanceId: actor.sessionId };
  const key = toInstanceKey(identity.machineId, identity.instanceId);
  const { handle, notify, record } = createHandle(actor, machine, identity, undefined, true, registry);
  const unregister = registry.register(handle);
  record(actor.getSnapshot());

  const stopInspecting = inspect(actor, key, registry, (snapshot) => {
    record(snapshot);
    notify();
  });

  return {
    machineId: identity.machineId,
    key,
    stop() {
      stopInspecting();
      unregister();
      actor.stop();
    },
  };
}
