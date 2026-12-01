'use client';

// The drag to a corner of the overlay of today (use-bubble-drag.ts and snap.ts of kotick), for the bar of this candidate.
// The corner that the bar goes to comes from the same math. Two parts are new: the bar goes past an edge of the window
// with resistance in place of a hard stop, and a spring that starts with the speed of the pointer takes it to the corner.

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import type { Corner } from '@/app/redesign/_board/scene';

interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

type Box = Point & Size;

interface Sample extends Point {
  time: number;
}

interface Bounds {
  root: Box;
  size: Size;
  slots: Record<Corner, Point>;
}

const CORNERS: readonly Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/** The pointer moves this far before a press becomes a drag, so that a click on a tool stays a click. */
const DRAG_THRESHOLD = 5;

const SAMPLE_COUNT = 6;
const SAMPLE_GAP_MS = 10;
const SPEED_WINDOW_MS = 100;
const SPEED_KEPT_PER_MS = 0.999;

/** The most that the bar goes past an edge of the window, in px. */
const BAND = 44;

/** The spring that takes the bar to its corner. The damping is under the critical value of 40, so the bar goes a little past. */
const STIFFNESS = 400;
const DAMPING = 34;

/** The most of the speed of the pointer that the spring starts with, in px per second. */
const MAX_SPEED = 3200;

function measureBounds(root: Box, bar: Box, corner: Corner): Bounds {
  const insetX = corner.endsWith('left') ? bar.x - root.x : root.x + root.width - bar.x - bar.width;
  const insetY = corner.startsWith('top') ? bar.y - root.y : root.y + root.height - bar.y - bar.height;
  const left = root.x + insetX;
  const right = root.x + root.width - insetX - bar.width;
  const top = root.y + insetY;
  const bottom = root.y + root.height - insetY - bar.height;

  return {
    root,
    size: { width: bar.width, height: bar.height },
    slots: {
      'top-left': { x: left, y: top },
      'top-right': { x: right, y: top },
      'bottom-left': { x: left, y: bottom },
      'bottom-right': { x: right, y: bottom },
    },
  };
}

/** The more the pointer goes past the edge, the less the bar follows. */
function resist(over: number): number {
  return (1 - 1 / ((over * 0.55) / BAND + 1)) * BAND;
}

function band(value: number, least: number, most: number): number {
  if (value < least) return least - resist(least - value);

  return value > most ? most + resist(value - most) : value;
}

function within(bounds: Bounds, point: Point): Point {
  const { root, size } = bounds;

  return {
    x: band(point.x, root.x, root.x + root.width - size.width),
    y: band(point.y, root.y, root.y + root.height - size.height),
  };
}

function addSample(samples: readonly Sample[], sample: Sample): readonly Sample[] {
  const last = samples.at(-1);

  if (last && sample.time - last.time < SAMPLE_GAP_MS) return samples;

  return [...samples.slice(1 - SAMPLE_COUNT), sample];
}

/** In px per second. */
function velocity(samples: readonly Sample[], time: number): Point {
  const recent = samples.filter((sample) => time - sample.time <= SPEED_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);

  if (!first || !last || first === last) return { x: 0, y: 0 };
  const seconds = (last.time - first.time) / 1000;

  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

function slideDistance(pxPerSecond: number): number {
  return ((pxPerSecond / 1000) * SPEED_KEPT_PER_MS) / (1 - SPEED_KEPT_PER_MS);
}

/** The corner that is nearest to the place where the bar would stop if it kept its speed. So a flick is enough. */
function snapCorner(bounds: Bounds, at: Point, speed: Point): Corner {
  const target = { x: at.x + slideDistance(speed.x), y: at.y + slideDistance(speed.y) };
  const distanceTo = (corner: Corner) => Math.hypot(bounds.slots[corner].x - target.x, bounds.slots[corner].y - target.y);

  return CORNERS.reduce((nearest, corner) => (distanceTo(corner) < distanceTo(nearest) ? corner : nearest));
}

interface Press {
  kind: 'pressed';
  pointerId: number;
  start: Point;
  bar: HTMLElement;
  root: HTMLElement;
  listeners: AbortController;
}

interface Drag extends Omit<Press, 'kind'> {
  kind: 'dragging';
  bounds: Bounds;
  origin: Point;
  at: Point;
  samples: readonly Sample[];
}

type Gesture = { kind: 'idle' } | Press | Drag | { kind: 'swallowing-click' };

interface CornerDragOptions {
  rootRef: RefObject<HTMLElement | null>;
  corner: Corner;
  enabled: boolean;
  onMove(corner: Corner): void;
}

function pointOf(event: Pick<PointerEvent, 'clientX' | 'clientY'>): Point {
  return { x: event.clientX, y: event.clientY };
}

function preventDefault(event: Event): void {
  event.preventDefault();
}

function clampSpeed(value: number): number {
  return Math.max(-MAX_SPEED, Math.min(MAX_SPEED, value));
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useCornerDrag({ rootRef, corner, enabled, onMove }: CornerDragOptions) {
  const gesture = useRef<Gesture>({ kind: 'idle' });
  const frame = useRef(0);
  const latest = useRef({ corner, onMove });
  // `dragging` is the time under the pointer. `moving` goes on until the bar rests in its corner.
  const [phase, setPhase] = useState<'rest' | 'dragging' | 'settling'>('rest');

  useEffect(() => {
    latest.current = { corner, onMove };
  });

  useEffect(
    () => () => {
      const current = gesture.current;

      if (current.kind === 'pressed' || current.kind === 'dragging') current.listeners.abort();
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  function onPointerDown(event: ReactPointerEvent<HTMLElement>): void {
    const current = gesture.current;

    // A second finger does not take the bar from the first one.
    if (current.kind === 'dragging') return;

    if (current.kind === 'pressed') current.listeners.abort();
    gesture.current = { kind: 'idle' };
    const root = rootRef.current;

    if (!enabled || event.button !== 0 || !root) return;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    window.addEventListener('pointermove', onPointerMove, options);
    window.addEventListener('pointerup', onPointerUp, options);
    window.addEventListener('pointercancel', onPointerCancel, options);
    // In the capture phase, so that Escape ends the drag and does not also release the previews.
    window.addEventListener('keydown', onKeyDown, { ...options, capture: true });
    window.addEventListener('selectstart', preventDefault, options);
    window.addEventListener('dragstart', preventDefault, options);

    gesture.current = { kind: 'pressed', pointerId: event.pointerId, start: pointOf(event), bar: event.currentTarget, root, listeners };
  }

  function onPointerMove(event: PointerEvent): void {
    const current = gesture.current;

    if ((current.kind !== 'pressed' && current.kind !== 'dragging') || current.pointerId !== event.pointerId) return;
    const pointer = pointOf(event);

    if (current.kind === 'pressed' && Math.hypot(pointer.x - current.start.x, pointer.y - current.start.y) < DRAG_THRESHOLD) return;
    const drag = current.kind === 'pressed' ? startDrag(current) : current;
    const at = within(drag.bounds, { x: drag.origin.x + pointer.x - drag.start.x, y: drag.origin.y + pointer.y - drag.start.y });
    const slot = drag.bounds.slots[latest.current.corner];
    // The transform is set on the bar itself. A custom property on a parent would restyle each child on each move.
    drag.bar.style.translate = `${at.x - slot.x}px ${at.y - slot.y}px`;
    gesture.current = { ...drag, at, samples: addSample(drag.samples, { ...pointer, time: event.timeStamp }) };
  }

  function onPointerUp(event: PointerEvent): void {
    const current = gesture.current;

    if ((current.kind !== 'pressed' && current.kind !== 'dragging') || current.pointerId !== event.pointerId) return;

    if (current.kind === 'pressed') {
      current.listeners.abort();
      gesture.current = { kind: 'idle' };

      return;
    }

    const speed = velocity(current.samples, event.timeStamp);
    settle(current, snapCorner(current.bounds, current.at, speed), speed);
  }

  function onPointerCancel(event: PointerEvent): void {
    const current = gesture.current;

    if (current.kind === 'dragging' && current.pointerId === event.pointerId) settle(current, latest.current.corner, { x: 0, y: 0 });
  }

  function onKeyDown(event: KeyboardEvent): void {
    const current = gesture.current;

    if (event.key !== 'Escape' || current.kind !== 'dragging') return;
    event.preventDefault();
    event.stopPropagation();
    settle(current, latest.current.corner, { x: 0, y: 0 });
  }

  function startDrag(press: Press): Drag {
    const { bar, root } = press;
    // A grab during the spring takes the bar from the place where it is.
    cancelAnimationFrame(frame.current);
    const { x, y } = bar.getBoundingClientRect();
    bar.style.translate = '';
    const bounds = measureBounds(root.getBoundingClientRect(), bar.getBoundingClientRect(), latest.current.corner);
    const slot = bounds.slots[latest.current.corner];
    bar.style.translate = `${x - slot.x}px ${y - slot.y}px`;
    // Without the capture, the drag stops when the pointer goes over a frame.
    bar.setPointerCapture(press.pointerId);
    setPhase('dragging');

    return { ...press, kind: 'dragging', bounds, origin: { x, y }, at: { x, y }, samples: [] };
  }

  function settle(drag: Drag, to: Corner, speed: Point): void {
    drag.listeners.abort();

    if (drag.bar.hasPointerCapture(drag.pointerId)) drag.bar.releasePointerCapture(drag.pointerId);
    gesture.current = { kind: 'swallowing-click' };

    // The bar is in its new corner before the spring starts, so the spring only has to bring the offset to zero.
    flushSync(() => {
      if (to !== latest.current.corner) latest.current.onMove(to);
      setPhase('settling');
    });
    const slot = drag.bounds.slots[to];
    spring(drag.bar, { x: drag.at.x - slot.x, y: drag.at.y - slot.y }, { x: clampSpeed(speed.x), y: clampSpeed(speed.y) });
  }

  function spring(bar: HTMLElement, from: Point, speed: Point): void {
    let { x, y } = from;
    let vx = speed.x;
    let vy = speed.y;
    let last = performance.now();

    function done(): void {
      bar.style.translate = '';
      setPhase('rest');
    }

    if (reducedMotion()) {
      done();

      return;
    }

    bar.style.translate = `${x}px ${y}px`;

    function step(now: number): void {
      // Small fixed steps keep the spring stable when a frame is late.
      let left = Math.min((now - last) / 1000, 1 / 20);
      last = now;

      while (left > 0) {
        const dt = Math.min(left, 1 / 240);
        vx += (-STIFFNESS * x - DAMPING * vx) * dt;
        vy += (-STIFFNESS * y - DAMPING * vy) * dt;
        x += vx * dt;
        y += vy * dt;
        left -= dt;
      }

      if (Math.hypot(x, y) < 0.4 && Math.hypot(vx, vy) < 12) {
        done();

        return;
      }

      bar.style.translate = `${x}px ${y}px`;
      frame.current = requestAnimationFrame(step);
    }

    frame.current = requestAnimationFrame(step);
  }

  /** The click that ends a drag is not a click on a tool. */
  function onClickCapture(event: MouseEvent<HTMLElement>): void {
    if (gesture.current.kind !== 'swallowing-click') return;
    gesture.current = { kind: 'idle' };
    event.preventDefault();
    event.stopPropagation();
  }

  return {
    handlers: enabled ? { onPointerDown, onClickCapture } : {},
    dragging: phase === 'dragging',
    moving: phase !== 'rest',
  };
}
