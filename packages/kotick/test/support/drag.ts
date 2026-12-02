import { fireEvent } from '@testing-library/react';
import { flush, overlay } from './panel';

export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  width: number;
  height: number;
}

export interface PointerStep extends Point {
  time: number;
}

const ROOT: Box = { x: 0, y: 0, width: 800, height: 600 };

const TILE = 40;
const OPEN_WIDTH = 179;
const INSET = 16;

const POINTER_ID = 1;

function element(selector: string): HTMLElement {
  const found = overlay().querySelector<HTMLElement>(selector);

  if (!found) throw new Error(`Nothing in the overlay matches ${selector}.`);

  return found;
}

/** The toolbar, which is a tile while it is closed. The drag handlers are on it. */
function bar(): HTMLElement {
  return element('[data-part="toolbar"]');
}

function cornerButton(): HTMLElement {
  return element('button[aria-expanded]');
}

function width(): number {
  return cornerButton().getAttribute('aria-expanded') === 'true' ? OPEN_WIDTH : TILE;
}

const laidOut = new WeakSet<Element>();

/**
 * Gives the root and the toolbar their client boxes, as the browser does. jsdom has no layout.
 * Under a `scale`, as in a scaled container, the root has a layout width of `box.width / scale`,
 * and the toolbar moves `scale` times its translate on the screen.
 */
export function layout(box: Box = ROOT, scale = 1): void {
  const root = element('[data-position]');
  const target = bar();
  laidOut.add(root);
  root.getBoundingClientRect = () => new DOMRect(box.x, box.y, box.width, box.height);
  Object.defineProperty(root, 'offsetWidth', { configurable: true, get: () => box.width / scale });

  target.getBoundingClientRect = () => {
    const corner = root.dataset.position ?? '';
    const [x = 0, y = 0] = target.style.translate.split(' ').map((part) => Number.parseFloat(part) || 0);
    const left = corner.endsWith('left') ? box.x + INSET : box.x + box.width - INSET - width();
    const top = corner.startsWith('top') ? box.y + INSET : box.y + box.height - INSET - TILE;

    return new DOMRect(left + x * scale, top + y * scale, width(), TILE);
  };
}

function ensureLayout(): void {
  if (!laidOut.has(element('[data-position]'))) layout();
}

export function barAt(): Point {
  ensureLayout();
  const { x, y } = bar().getBoundingClientRect();

  return { x, y };
}

/** The center of the corner button in the bottom right corner, where each test starts. */
export function cornerCenter(box: Box = ROOT): Point {
  return { x: box.x + box.width - INSET - TILE / 2, y: box.y + box.height - INSET - TILE / 2 };
}

export function corner(): string | undefined {
  return element('[data-position]').dataset.position;
}

/** The capture is on the toolbar. Without it, a pointer over the corner end of the toolbar is on the corner button. */
function targetAt(point: Point): Element {
  if (bar().hasPointerCapture(POINTER_ID)) return bar();
  const { x, y } = barAt();
  const left = x + width() - TILE;
  const over = point.x >= left && point.x < left + TILE && point.y >= y && point.y < y + TILE;

  return over ? cornerButton() : document.body;
}

function dispatch(type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', step: PointerStep): Element {
  const target = type === 'pointerdown' ? cornerButton() : targetAt(step);

  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: POINTER_ID,
    pointerType: 'mouse',
    isPrimary: true,
    clientX: step.x,
    clientY: step.y,
    button: type === 'pointermove' ? -1 : 0,
    buttons: type === 'pointerdown' || type === 'pointermove' ? 1 : 0,
  });

  // The constructor takes no time, and the drag reads the speed of the pointer from the times of its events.
  Object.defineProperty(event, 'timeStamp', { value: step.time });
  fireEvent(target, event);

  return target;
}

export function press(step: PointerStep): void {
  ensureLayout();
  dispatch('pointerdown', step);
}

export function move(step: PointerStep): void {
  dispatch('pointermove', step);
}

export async function release(step: PointerStep): Promise<void> {
  fireEvent.click(dispatch('pointerup', step));
  await flush();
}

export async function cancelPress(step: PointerStep): Promise<void> {
  dispatch('pointercancel', step);
  await flush();
}

export async function drag(steps: readonly PointerStep[]): Promise<{ box: Point; captured: boolean }> {
  const [first, ...rest] = steps;
  const last = rest.at(-1);

  if (!first || !last) throw new Error('A drag needs a press and a release.');
  press(first);

  for (const step of rest.slice(0, -1)) move(step);
  const before = { box: barAt(), captured: bar().hasPointerCapture(POINTER_ID) };
  await release(last);

  return before;
}

export function stroke(from: Point, to: Point, timing: { moves: number; every: number; hold: number }): PointerStep[] {
  const moves = Array.from({ length: timing.moves }, (_, index) => {
    const part = (index + 1) / timing.moves;

    return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, time: timing.every * (index + 1) };
  });

  return [{ ...from, time: 0 }, ...moves, { ...to, time: timing.every * timing.moves + timing.hold }];
}

export const SLOW = { moves: 4, every: 1000, hold: 100 };
