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

export function isPosition(value: unknown): value is Position {
  return POSITIONS.some((position) => position === value);
}

export function verticalOf(position: Position): Vertical {
  if (position.startsWith('top')) return 'top';

  return position.startsWith('bottom') ? 'bottom' : 'center';
}

export function horizontalOf(position: Position): Horizontal {
  if (position.endsWith('left')) return 'left';

  return position.endsWith('right') ? 'right' : 'center';
}
