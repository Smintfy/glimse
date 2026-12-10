import type { Position } from '../types';

export type Vertical = 'top' | 'center' | 'bottom';

export type Horizontal = 'left' | 'center' | 'right';

/** What a position says about the toolbar and the panel. */
export interface Layout {
  vertical: Vertical;
  horizontal: Horizontal;
  /** The axis of the open toolbar. It is a column only at the center of a side, where the panel opens beside it. */
  bar: 'row' | 'column';
  /** The end of the toolbar with the corner button. */
  end: 'left' | 'right' | 'bottom';
}

/** A row for each position, in the order of the Position select. */
const LAYOUTS: Record<Position, Layout> = {
  'top-left': { vertical: 'top', horizontal: 'left', bar: 'row', end: 'left' },
  'top-center': { vertical: 'top', horizontal: 'center', bar: 'row', end: 'right' },
  'top-right': { vertical: 'top', horizontal: 'right', bar: 'row', end: 'right' },
  'center-left': { vertical: 'center', horizontal: 'left', bar: 'column', end: 'bottom' },
  'center-right': { vertical: 'center', horizontal: 'right', bar: 'column', end: 'bottom' },
  'bottom-left': { vertical: 'bottom', horizontal: 'left', bar: 'row', end: 'left' },
  'bottom-center': { vertical: 'bottom', horizontal: 'center', bar: 'row', end: 'right' },
  'bottom-right': { vertical: 'bottom', horizontal: 'right', bar: 'row', end: 'right' },
};

export function isPosition(value: unknown): value is Position {
  return typeof value === 'string' && Object.hasOwn(LAYOUTS, value);
}

export const POSITIONS: ReadonlyArray<Position> = Object.keys(LAYOUTS).filter(isPosition);

export function layoutOf(position: Position): Layout {
  return LAYOUTS[position];
}

/** A corner of the frame. A free toolbar has the layout of the corner of the quarter of the frame that its center is in. */
export type Corner = Extract<Position, `${'top' | 'bottom'}-${'left' | 'right'}`>;

const CORNERS: ReadonlyArray<Corner> = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/**
 * The place of a toolbar in Free dock.
 * `corner` is the quarter of the frame that the toolbar was dropped in.
 * `x` and `y` are CSS px from the two edges of `corner` to the near sides of the toolbar, so a resize keeps them.
 */
export interface FreeSpot {
  corner: Corner;
  x: number;
  y: number;
}

/** A slot in Snap dock, or a spot in Free dock. The kind of value is the dock, so the two cannot disagree. */
export type Placement = Position | FreeSpot;

export const DOCKS = ['snap', 'free'] as const;

export type Dock = (typeof DOCKS)[number];

export function isFreeSpot(value: unknown): value is FreeSpot {
  return (
    typeof value === 'object' &&
    value !== null &&
    'corner' in value &&
    'x' in value &&
    'y' in value &&
    CORNERS.some((corner) => corner === value.corner) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y)
  );
}

/** True for a slot in Snap dock, and false for a spot in Free dock. */
export function isSlot(placement: Placement): placement is Position {
  return typeof placement === 'string';
}

export function dockOf(placement: Placement): Dock {
  return isSlot(placement) ? 'snap' : 'free';
}
