import type { AnyActorRef } from 'xstate';
import { nextInstanceId } from '../core/instance-id';
import { getPageRegistry } from '../core/registry';
import { warnOnce } from '../core/warn-once';
import { isMachineActor } from './actor';
import type { MachineActor } from './actor';
import { resolveMachineId } from './identity';
import type { DebugOptions } from './options';
import { findBinding, getBinding, isProxy } from './proxy';

const connected = new WeakSet<object>();

/**
 * Registers an actor created outside React and returns its proxy; use the proxy wherever the app reads the actor.
 * The actor is registered at once and unregistered when it's done, failed or stopped. Actors that aren't machines,
 * that already stopped or that have `disabled` set come back unchanged. An actor connected before, or created by one
 * of the hooks, gets the proxy it already has without registering again; so does a proxy.
 */
export function connect<TActor extends AnyActorRef>(actor: TActor, options?: DebugOptions): TActor {
  if (isProxy(actor)) {
    return existing(actor, options);
  }

  if (options?.disabled || !isMachineActor(actor)) {
    return actor;
  }

  const binding = findBinding(actor);

  if (binding) {
    return existing(binding.proxy, options);
  }

  if (!isActive(actor)) {
    return actor;
  }

  const created = getBinding(actor, getPageRegistry());
  connected.add(created.proxy);
  created
    .registration({ machineId: resolveMachineId(actor.logic, options?.id), instanceId: nextInstanceId(), label: options?.label })
    .connect({ untilStopped: true });

  return created.proxy;
}

/** XState's production build gives no snapshot while the actor starts. */
function isActive(actor: MachineActor): boolean {
  return actor.getSnapshot()?.status === 'active';
}

/** A hook's proxy keeps the id and label of the hook. A proxy that connect() made needs no warning. */
function existing<TActor extends AnyActorRef>(proxy: TActor, options: DebugOptions | undefined): TActor {
  if (connected.has(proxy)) {
    return proxy;
  }

  if (options?.id === undefined && options?.label === undefined) {
    return proxy;
  }

  warnOnce(
    proxy,
    `[glimse] connect() was given an actor that a hook already registers, so it keeps the hook's id and label. Remove the connect() call, and set debug on the hook.`,
  );

  return proxy;
}
