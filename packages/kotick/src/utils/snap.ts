import type { Position } from '../types';
import { horizontalOf, POSITIONS, verticalOf, type Horizontal, type Vertical } from './position';

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Box = Point & Size;

export interface Sample extends Point {
  time: number;
}

/**
 * The frame and the toolbar of a drag. The toolbar is vertical at the center of a side, so its size changes with its position.
 * `size` is its size during the drag, and `long` and `short` are its sides in any position.
 */
export interface Bounds {
  root: Box;
  size: Size;
  inset: number;
  long: number;
  short: number;
}

const SAMPLE_COUNT = 6;
const SAMPLE_GAP_MS = 10;

const SPEED_WINDOW_MS = 100;

const SPEED_KEPT_PER_MS = 0.999;

/** The most that the toolbar goes past an edge of its frame, in px. */
const BAND = 44;

/** The space between the toolbar and the edge of the frame. A position is at an edge on one axis at least, and the space is the same on the two axes. */
function measureInset(root: Box, bar: Box, position: Position): number {
  const horizontal = horizontalOf(position);

  if (horizontal === 'left') return bar.x - root.x;

  if (horizontal === 'right') return root.x + root.width - bar.x - bar.width;

  return verticalOf(position) === 'top' ? bar.y - root.y : root.y + root.height - bar.y - bar.height;
}

export function measureBounds(root: Box, bar: Box, position: Position): Bounds {
  return {
    root,
    size: { width: bar.width, height: bar.height },
    inset: measureInset(root, bar, position),
    long: Math.max(bar.width, bar.height),
    short: Math.min(bar.width, bar.height),
  };
}

function sizeAt({ long, short }: Bounds, position: Position): Size {
  return verticalOf(position) === 'center' ? { width: short, height: long } : { width: long, height: short };
}

/** The top left corner of the toolbar at a position, in the shape that it has there. */
export function slotOf(bounds: Bounds, position: Position): Point {
  const { root, inset } = bounds;
  const { width, height } = sizeAt(bounds, position);

  const x: Record<Horizontal, number> = {
    left: root.x + inset,
    center: root.x + (root.width - width) / 2,
    right: root.x + root.width - inset - width,
  };

  const y: Record<Vertical, number> = {
    top: root.y + inset,
    center: root.y + (root.height - height) / 2,
    bottom: root.y + root.height - inset - height,
  };

  return { x: x[horizontalOf(position)], y: y[verticalOf(position)] };
}

/** The center of the toolbar at a position. The centers compare a toolbar with a toolbar of the other shape. */
export function centerOf(bounds: Bounds, position: Position): Point {
  const slot = slotOf(bounds, position);
  const { width, height } = sizeAt(bounds, position);

  return { x: slot.x + width / 2, y: slot.y + height / 2 };
}

/** The more the pointer goes past the edge, the less the toolbar follows. */
function resist(over: number): number {
  return (1 - 1 / ((over * 0.55) / BAND + 1)) * BAND;
}

function band(value: number, least: number, most: number): number {
  if (value < least) return least - resist(least - value);

  return value > most ? most + resist(value - most) : value;
}

/** The place of the toolbar for a pointer at `point`. Past an edge of the frame, the toolbar follows with resistance. */
export function within(bounds: Bounds, point: Point): Point {
  const { root, size } = bounds;

  return {
    x: band(point.x, root.x, root.x + root.width - size.width),
    y: band(point.y, root.y, root.y + root.height - size.height),
  };
}

export function addSample(samples: readonly Sample[], sample: Sample): readonly Sample[] {
  const last = samples.at(-1);

  if (last && sample.time - last.time < SAMPLE_GAP_MS) return samples;

  return [...samples.slice(1 - SAMPLE_COUNT), sample];
}

/** In px per second. */
export function velocity(samples: readonly Sample[], time: number): Point {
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

/** The position that is nearest to the place where the toolbar would stop if it kept its speed. So a flick is enough. */
export function snapPosition(bounds: Bounds, at: Point, speed: Point): Position {
  const target = {
    x: at.x + bounds.size.width / 2 + slideDistance(speed.x),
    y: at.y + bounds.size.height / 2 + slideDistance(speed.y),
  };

  const distanceTo = (position: Position) => {
    const center = centerOf(bounds, position);

    return Math.hypot(center.x - target.x, center.y - target.y);
  };

  return POSITIONS.reduce((nearest, position) => (distanceTo(position) < distanceTo(nearest) ? position : nearest));
}
