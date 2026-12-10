import type { Position } from '../types';
import { layoutOf, POSITIONS } from './position';
import type { Corner, FreeSpot, Horizontal, Vertical } from './position';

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
 * `scale` is the ratio of client px to the CSS px of the overlay, and `inset` is the space between a slot and the edge in client px.
 */
export interface Bounds {
  root: Box;
  size: Size;
  scale: number;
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

/**
 * The margin of `.stack` in styles.css, in CSS px.
 * It only selects the slot that is nearest to a drop. The place of the toolbar at a slot is measured.
 */
const SLOT_INSET = 16;

/** The least space between a free toolbar and the edge of the frame, in CSS px. The CSS clamp of a free stack uses the same 8px. */
const FREE_MARGIN = 8;

/** The short side of the toolbar in styles.css, in CSS px. */
const BAR_SHORT = 40;

export function measureBounds(root: Box, bar: Box, scale: number): Bounds {
  return {
    root,
    size: { width: bar.width, height: bar.height },
    scale,
    inset: SLOT_INSET * scale,
    long: Math.max(bar.width, bar.height),
    short: Math.min(bar.width, bar.height),
  };
}

function sizeAt({ long, short }: Bounds, position: Position): Size {
  return layoutOf(position).bar === 'column' ? { width: short, height: long } : { width: long, height: short };
}

/** The center of the toolbar at a slot, in the shape that it has there. The centers compare a toolbar with a toolbar of the other shape. */
function centerOf(bounds: Bounds, position: Position): Point {
  const { root, inset } = bounds;
  const { vertical, horizontal } = layoutOf(position);
  const { width, height } = sizeAt(bounds, position);

  const x: Record<Horizontal, number> = {
    left: root.x + inset + width / 2,
    center: root.x + root.width / 2,
    right: root.x + root.width - inset - width / 2,
  };

  const y: Record<Vertical, number> = {
    top: root.y + inset + height / 2,
    center: root.y + root.height / 2,
    bottom: root.y + root.height - inset - height / 2,
  };

  return { x: x[horizontal], y: y[vertical] };
}

/**
 * The free spot of a toolbar at `bar`, kept inside the frame.
 * A free toolbar is horizontal, so a vertical toolbar keeps the gap to its near side edge and the height of its center.
 * A center on the middle line of the frame is in the right or the bottom half.
 */
export function freeSpotOf(bounds: Bounds, bar: Box): FreeSpot {
  const { root, long, short, scale } = bounds;
  const margin = FREE_MARGIN * scale;
  const onLeft = bar.x + bar.width / 2 < root.x + root.width / 2;
  const x = clamp(onLeft ? bar.x : bar.x + bar.width - long, root.x + margin, root.x + root.width - margin - long);
  const y = clamp(bar.y + (bar.height - short) / 2, root.y + margin, root.y + root.height - margin - short);
  const right = x + long / 2 >= root.x + root.width / 2;
  const bottom = y + short / 2 >= root.y + root.height / 2;

  return {
    corner: `${bottom ? 'bottom' : 'top'}-${right ? 'right' : 'left'}`,
    x: (right ? root.x + root.width - x - long : x - root.x) / scale,
    y: (bottom ? root.y + root.height - y - short : y - root.y) / scale,
  };
}

/**
 * The corner whose layout a free toolbar has in a frame of this height, in CSS px: the half of the frame that its center is in.
 * The spot keeps the corner of the drop, and the CSS keeps the toolbar at its offsets from the edges of that corner.
 * In a frame that is shorter than at the drop, the toolbar can be in the other half, where the panel has room only on the other side.
 * As in `freeSpotOf`, a center on the middle line of the frame is in the bottom half.
 */
export function cornerIn(spot: FreeSpot, frameHeight: number): Corner {
  const { vertical, horizontal } = layoutOf(spot.corner);
  const gap = clamp(spot.y, FREE_MARGIN, frameHeight - FREE_MARGIN - BAR_SHORT);
  const top = vertical === 'top' ? gap : frameHeight - gap - BAR_SHORT;
  const bottom = top + BAR_SHORT / 2 >= frameHeight / 2;

  return `${bottom ? 'bottom' : 'top'}-${horizontal === 'left' ? 'left' : 'right'}`;
}

export function clamp(value: number, least: number, most: number): number {
  return Math.max(least, Math.min(most, value));
}

/** The more the pointer goes past the edge, the less the toolbar follows. */
function resist(over: number): number {
  return (1 - 1 / ((over * 0.55) / BAND + 1)) * BAND;
}

function band(value: number, least: number, most: number): number {
  if (value < least) {
    return least - resist(least - value);
  }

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

export function addSample(samples: ReadonlyArray<Sample>, sample: Sample): ReadonlyArray<Sample> {
  const last = samples.at(-1);

  if (last && sample.time - last.time < SAMPLE_GAP_MS) {
    return samples;
  }

  return [...samples.slice(1 - SAMPLE_COUNT), sample];
}

/** In px per second. */
export function velocity(samples: ReadonlyArray<Sample>, time: number): Point {
  const recent = samples.filter((sample) => time - sample.time <= SPEED_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);

  if (!first || !last || first === last) {
    return { x: 0, y: 0 };
  }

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
