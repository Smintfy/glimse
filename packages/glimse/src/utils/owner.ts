// SAFETY: This module reads the internals of React, which React does not document: the fiber that React keeps on
// each DOM node, its `return`, `child`, `sibling`, `alternate`, `tag` and `stateNode`, and the hooks of a function
// component in `memoizedState` and `next`. A type guard checks each value before the walk reads it. When a key or a shape is
// missing, the result is "no owner", never an error.

import { isOwnerMark, OWNER } from '../core/owner-mark';

const FIBER_PREFIX = '__reactFiber$';

/** FunctionComponent, ForwardRef, MemoComponent and SimpleMemoComponent. Only these keep their hooks in `memoizedState`. */
const FUNCTION_TAGS: ReadonlySet<number> = new Set([0, 11, 14, 15]);

/** HostComponent, and HostSingleton for `<body>` in React 19. Their `stateNode` is the DOM element. */
const HOST_TAGS: ReadonlySet<number> = new Set([5, 27]);

/** The fields of a React fiber that the walk reads. The guard checks only that they are there. */
interface Fiber {
  tag: number;
  return: unknown;
  child: unknown;
  sibling: unknown;
  alternate: unknown;
  stateNode: unknown;
  memoizedState: unknown;
}

/** An item of the list of hooks of a function component. */
interface Hook {
  memoizedState: unknown;
  next: unknown;
}

export interface Owner<T> {
  /** What `lookup` gave for the instance id. */
  owner: T;
  /**
   * The nearest DOM elements of the component. A component can return a fragment, so it can have more than one.
   * Each call finds them again, because a render of the component can replace them.
   */
  nodes: () => Array<Element>;
}

/**
 * The nearest component up the tree from `element` whose hooks hold the mark of an instance that `lookup` knows.
 * A component that owns a disabled hook has a mark that `lookup` doesn't know, so the walk goes on to its parents.
 * When one component owns two instances, the first one in hook order wins.
 */
export function findOwner<T>(element: Element, lookup: (instanceId: string) => T | undefined): Owner<T> | undefined {
  try {
    for (let fiber = fiberOf(element); fiber; fiber = isFiber(fiber.return) ? fiber.return : undefined) {
      if (!FUNCTION_TAGS.has(fiber.tag)) {
        continue;
      }

      for (let hook = fiber.memoizedState; isHook(hook); hook = hook.next) {
        const owner = isOwnerMark(hook.memoizedState) ? lookup(hook.memoizedState[OWNER]) : undefined;

        if (owner !== undefined) {
          return { owner, nodes: () => nodesOf(fiber) };
        }
      }
    }
  } catch {
    // A getter of an app value in a hook can throw.
  }

  return undefined;
}

/** The union of the boxes of the elements, or undefined when none of them shows. */
export function boxOf(nodes: ReadonlyArray<Element>): DOMRect | undefined {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;

  for (const node of nodes) {
    if (!node.isConnected) {
      continue;
    }

    const box = node.getBoundingClientRect();

    if (box.width === 0 && box.height === 0) {
      continue;
    }

    left = Math.min(left, box.left);
    top = Math.min(top, box.top);
    right = Math.max(right, box.right);
    bottom = Math.max(bottom, box.bottom);
  }

  return left === Infinity ? undefined : new DOMRect(left, top, right - left, bottom - top);
}

function fiberOf(element: Element): Fiber | undefined {
  for (const [key, value] of Object.entries(element)) {
    if (key.startsWith(FIBER_PREFIX)) {
      return isFiber(value) ? value : undefined;
    }
  }

  return undefined;
}

/**
 * The nearest DOM elements of a component.
 * React keeps two copies of a fiber, and the copy that a DOM node points to can be one render old.
 * So the elements come from the two copies. boxOf() ignores an element that left the page.
 */
function nodesOf(fiber: Fiber): Array<Element> {
  const nodes = hostNodes(isFiber(fiber.child) ? fiber.child : undefined, []);
  const other = isFiber(fiber.alternate) && isFiber(fiber.alternate.child) ? fiber.alternate.child : undefined;

  for (const node of hostNodes(other, [])) {
    if (!nodes.includes(node)) {
      nodes.push(node);
    }
  }

  return nodes;
}

/** The check reads nodeType, not instanceof, so it holds for an element of another window, as isElement() does. */
function isElementNode(value: unknown): value is Element {
  return typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === Node.ELEMENT_NODE;
}

/** The first DOM element down each branch from `fiber` and its siblings. */
function hostNodes(first: Fiber | undefined, into: Array<Element>): Array<Element> {
  for (let node = first; node; node = isFiber(node.sibling) ? node.sibling : undefined) {
    if (HOST_TAGS.has(node.tag) && isElementNode(node.stateNode)) {
      into.push(node.stateNode);
    } else {
      hostNodes(isFiber(node.child) ? node.child : undefined, into);
    }
  }

  return into;
}

function isFiber(value: unknown): value is Fiber {
  return (
    typeof value === 'object' &&
    value !== null &&
    'tag' in value &&
    typeof value.tag === 'number' &&
    'return' in value &&
    'child' in value &&
    'sibling' in value &&
    'alternate' in value &&
    'stateNode' in value &&
    'memoizedState' in value
  );
}

function isHook(value: unknown): value is Hook {
  return typeof value === 'object' && value !== null && 'memoizedState' in value && 'next' in value;
}
