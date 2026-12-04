import type { Position } from '../types';

export type Vertical = 'top' | 'center' | 'bottom';

export type Horizontal = 'left' | 'center' | 'right';

export const POSITIONS: readonly Position[] = [
  'top-left',
  'top-center',
  'top-right',
  'center-left',
  'center-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

/** A corner of the frame. A free toolbar has the layout of the corner of the quarter of the frame that its center is in. */
export type Corner = Extract<Position, `${'top' | 'bottom'}-${'left' | 'right'}`>;

const CORNERS: readonly Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/**
 * The place of a toolbar in Free dock.
 * `x` and `y` are CSS px from the two edges of `corner` to the near sides of the toolbar, so a resize keeps them.
 */
export interface FreeSpot {
  corner: Corner;
  x: number;
  y: number;
}

/** A slot in Snap dock, or a spot in Free dock. The kind of value is the dock, so the two cannot disagree. */
export type Placement = Position | FreeSpot;

export type Dock = 'snap' | 'free';

export function isPosition(value: unknown): value is Position {
  return POSITIONS.some((position) => position === value);
}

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

/** The position whose layout the toolbar and the panel have: the slot, or the corner of a free spot. */
export function layoutOf(placement: Placement): Position {
  return isSlot(placement) ? placement : placement.corner;
}

export function verticalOf(position: Position): Vertical {
  if (position.startsWith('top')) return 'top';

  return position.startsWith('bottom') ? 'bottom' : 'center';
}

export function horizontalOf(position: Position): Horizontal {
  if (position.endsWith('left')) return 'left';

  return position.endsWith('right') ? 'right' : 'center';
}
