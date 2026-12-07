import { nextInstanceId } from './instance-id';

/**
 * The key of the instance id in the state of a hook that owns an instance.
 * The Pick tool of the overlay finds it in the hooks of a component.
 * It is a global symbol, so the overlay of one copy of glimse finds the hooks of another copy on the page.
 */
export const OWNER = Symbol.for('glimse.owner');

/** An object that a hook keeps in a useState, so that its component tells which instance it owns. */
export interface OwnerMark {
  readonly [OWNER]: string;
}

export function createOwnerMark(): OwnerMark {
  return { [OWNER]: nextInstanceId() };
}

export function isOwnerMark(value: unknown): value is OwnerMark {
  return typeof value === 'object' && value !== null && OWNER in value && typeof value[OWNER] === 'string';
}
