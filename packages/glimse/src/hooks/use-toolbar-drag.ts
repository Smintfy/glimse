import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from '../utils/motion';
import { dockOf } from '../utils/position';
import type { Dock, Placement } from '../utils/position';
import { scaleOf } from '../utils/scale';
import { addSample, freeSpotOf, measureBounds, snapPosition, velocity, within } from '../utils/snap';
import type { Bounds, Point, Sample } from '../utils/snap';
import { useLatest } from './use-latest';

/** The pointer moves this far before a press becomes a drag, so that a click on a tool stays a click. */
const DRAG_THRESHOLD = 5;

/**
 * A finger moves more during a tap, and the browser still sends the click: Chrome up to 15px.
 * A press of a finger or a pen that becomes a drag sooner swallows the click of its tap, so the tool does nothing.
 */
const TOUCH_DRAG_THRESHOLD = 16;

/** The spring that takes the toolbar to its position. The damping is under the critical value of 40, so the toolbar goes a little past. */
const STIFFNESS = 400;
const DAMPING = 34;

/** The most of the speed of the pointer that the spring starts with, in px per second. */
const MAX_SPEED = 3200;

const NO_SPEED: Point = { x: 0, y: 0 };

interface Press {
  kind: 'pressed';
  pointerId: number;
  start: Point;
  threshold: number;
  bar: HTMLElement;
  root: HTMLElement;
  listeners: AbortController;
}

/**
 * The points of a drag are client px. Only the translate of the toolbar is in its own CSS px, which differ under a scale.
 * `slot` is the place of the toolbar at rest at the grab. CSS can keep a free toolbar inside a smaller window, so it is measured.
 */
interface Drag extends Omit<Press, 'kind'> {
  kind: 'dragging';
  bounds: Bounds;
  slot: Point;
  origin: Point;
  at: Point;
  samples: ReadonlyArray<Sample>;
}

type Gesture = { kind: 'idle' } | Press | Drag | { kind: 'swallowing-click' };

/** `dragging` is the time under the pointer. `settling` goes on until the toolbar rests at its position. */
type Phase = 'rest' | 'dragging' | 'settling';

interface ToolbarDragOptions {
  rootRef: RefObject<HTMLElement | null>;
  placement: Placement;
  onMove: (placement: Placement) => void;
}

/**
 * The drag of the toolbar. In Snap dock it goes to a corner or to the center of an edge, and in Free dock it stays where it is dropped.
 * Put the handlers on the toolbar.
 */
export function useToolbarDrag({ rootRef, placement, onMove }: ToolbarDragOptions) {
  const gesture = useRef<Gesture>({ kind: 'idle' });
  const frame = useRef(0);
  const latest = useLatest({ placement, onMove });
  const [phase, setPhase] = useState<Phase>('rest');

  useEffect(
    () => () => {
      const current = gesture.current;

      if (isActive(current)) {
        end(current, 'idle');
      }

      cancelAnimationFrame(frame.current);
    },
    [],
  );

  function onPointerDown(event: ReactPointerEvent<HTMLElement>): void {
    const current = gesture.current;

    // A second finger does not take the toolbar from the first one.
    if (current.kind === 'dragging') {
      return;
    }

    // A press can lose its pointerup, such as over a frame before the capture, so a new press replaces it.
    if (current.kind === 'pressed') {
      end(current, 'idle');
    }

    gesture.current = { kind: 'idle' };
    const root = rootRef.current;

    if (event.button !== 0 || !root) {
      return;
    }

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    window.addEventListener('pointermove', onPointerMove, options);
    window.addEventListener('pointerup', onPointerUp, options);
    window.addEventListener('pointercancel', onPointerCancel, options);
    // In the capture phase, so that Escape ends the drag and does not also release the previews.
    window.addEventListener('keydown', onKeyDown, { ...options, capture: true });
    window.addEventListener('selectstart', preventDefault, options);
    // The toolbar moves away from the press, so the browser would drag a link or an image under the press point.
    window.addEventListener('dragstart', preventDefault, options);

    gesture.current = {
      kind: 'pressed',
      pointerId: event.pointerId,
      start: pointOf(event),
      threshold: event.pointerType === 'mouse' ? DRAG_THRESHOLD : TOUCH_DRAG_THRESHOLD,
      bar: event.currentTarget,
      root,
      listeners,
    };
  }

  function onPointerMove(event: PointerEvent): void {
    const current = gesture.current;

    if (!isTracked(current, event)) {
      return;
    }

    const pointer = pointOf(event);

    if (current.kind === 'pressed' && distance(pointer, current.start) < current.threshold) {
      return;
    }

    const drag = current.kind === 'pressed' ? startDrag(current) : current;
    const moved = { x: drag.origin.x + pointer.x - drag.start.x, y: drag.origin.y + pointer.y - drag.start.y };
    const at = within(drag.bounds, moved);
    setOffset(drag, at);
    gesture.current = { ...drag, at, samples: addSample(drag.samples, { ...pointer, time: event.timeStamp }) };
  }

  function onPointerUp(event: PointerEvent): void {
    const current = gesture.current;

    if (!isTracked(current, event)) {
      return;
    }

    if (current.kind === 'pressed') {
      end(current, 'idle');

      return;
    }

    if (dockOf(latest.current.placement) === 'free') {
      // A free toolbar stays where it is dropped, so a flick does not move it on.
      settle(current, freeSpotOf(current.bounds, { ...current.at, ...current.bounds.size }), NO_SPEED);

      return;
    }

    const speed = velocity(current.samples, event.timeStamp);
    settle(current, snapPosition(current.bounds, current.at, speed), speed);
  }

  function onPointerCancel(event: PointerEvent): void {
    if (isTracked(gesture.current, event)) {
      cancel();
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || gesture.current.kind !== 'dragging') {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    cancel();
  }

  function startDrag(press: Press): Drag {
    const { bar, root } = press;
    // A grab during the spring takes the toolbar from the place where it is.
    cancelAnimationFrame(frame.current);
    const { x, y } = bar.getBoundingClientRect();
    const rest = restBox(bar);
    const bounds = measureBounds(root.getBoundingClientRect(), rest, scaleOf(root));
    const origin = { x, y };
    const drag: Drag = { ...press, kind: 'dragging', bounds, slot: { x: rest.x, y: rest.y }, origin, at: origin, samples: [] };
    setOffset(drag, origin);
    // Without the capture, the drag stops when the pointer goes over a frame.
    bar.setPointerCapture(press.pointerId);
    setPhase('dragging');

    return drag;
  }

  function cancel(): void {
    const current = gesture.current;

    if (current.kind === 'pressed') {
      end(current, 'idle');
    }

    if (current.kind === 'dragging') {
      settle(current, latest.current.placement, NO_SPEED);
    }
  }

  function settle(drag: Drag, placement: Placement, speed: Point): void {
    end(drag, 'swallowing-click');

    // The toolbar is at its new placement before the spring starts, so the spring only has to bring the offset to zero.
    flushSync(() => {
      // A new free spot is a new object, so it always moves. Escape passes the current placement, and stores nothing.
      if (placement !== latest.current.placement) {
        latest.current.onMove(placement);
      }

      setPhase('settling');
    });
    // The CSS gives the toolbar its place and its shape, so the place where the spring ends is measured, as at the grab.
    // The offset is between centers, because the toolbar changes its shape between a corner and the center of a side.
    const home = restBox(drag.bar);
    const { width, height } = drag.bounds.size;

    spring(
      drag,
      { x: drag.at.x + width / 2 - (home.x + home.width / 2), y: drag.at.y + height / 2 - (home.y + home.height / 2) },
      speed,
    );
  }

  /** Puts the toolbar in the other dock without moving it on the screen: the free spot under it, or the slot nearest to it. */
  function redock(dock: Dock): void {
    const root = rootRef.current;
    const bar = root?.querySelector<HTMLElement>('[data-part="toolbar"]');

    if (!root || !bar || dockOf(latest.current.placement) === dock) {
      return;
    }

    const box = bar.getBoundingClientRect();
    const bounds = measureBounds(root.getBoundingClientRect(), box, scaleOf(root));
    // No spring, as for a slot from the Position select.
    latest.current.onMove(dock === 'free' ? freeSpotOf(bounds, box) : snapPosition(bounds, box, NO_SPEED));
  }

  function spring({ bar, bounds: { scale } }: Drag, from: Point, speed: Point): void {
    let { x, y } = from;
    let vx = clampSpeed(speed.x);
    let vy = clampSpeed(speed.y);
    let last = performance.now();

    function rest(): void {
      bar.style.removeProperty('translate');
      setPhase('rest');
    }

    if (prefersReducedMotion()) {
      rest();

      return;
    }

    bar.style.translate = translate(x, y, scale);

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
        rest();

        return;
      }

      bar.style.translate = translate(x, y, scale);
      frame.current = requestAnimationFrame(step);
    }

    frame.current = requestAnimationFrame(step);
  }

  function end(current: Press | Drag, next: 'idle' | 'swallowing-click'): void {
    current.listeners.abort();

    if (current.kind === 'dragging' && current.bar.hasPointerCapture(current.pointerId)) {
      current.bar.releasePointerCapture(current.pointerId);
    }

    gesture.current = { kind: next };
  }

  /** The click that ends a drag is not a click on a tool. */
  function onClickCapture(event: MouseEvent<HTMLElement>): void {
    if (gesture.current.kind !== 'swallowing-click') {
      return;
    }

    gesture.current = { kind: 'idle' };
    event.preventDefault();
    event.stopPropagation();
  }

  return { handlers: { onPointerDown, onClickCapture }, dragging: phase === 'dragging', moving: phase !== 'rest', redock };
}

function isActive(gesture: Gesture): gesture is Press | Drag {
  return gesture.kind === 'pressed' || gesture.kind === 'dragging';
}

function isTracked(gesture: Gesture, event: PointerEvent): gesture is Press | Drag {
  return isActive(gesture) && gesture.pointerId === event.pointerId;
}

function pointOf(event: Pick<PointerEvent, 'clientX' | 'clientY'>): Point {
  return { x: event.clientX, y: event.clientY };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function preventDefault(event: Event): void {
  event.preventDefault();
}

/** The box of the toolbar at rest, without the offset of a drag or of a spring. */
function restBox(bar: HTMLElement): DOMRect {
  bar.style.removeProperty('translate');

  return bar.getBoundingClientRect();
}

function clampSpeed(value: number): number {
  return Math.max(-MAX_SPEED, Math.min(MAX_SPEED, value));
}

/** The transform is on the toolbar itself. A custom property on a parent would restyle each child on each move. */
function setOffset({ bar, bounds, slot }: Drag, at: Point): void {
  bar.style.translate = translate(at.x - slot.x, at.y - slot.y, bounds.scale);
}

function translate(x: number, y: number, scale: number): string {
  return `${x / scale}px ${y / scale}px`;
}
