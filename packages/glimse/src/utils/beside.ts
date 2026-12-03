import { clamp } from './snap';
import type { Box, Size } from './snap';

export const PICK_PLACES = ['beside', 'toolbar'] as const;

/**
 * The place where a pick opens the machines panel.
 * `beside` opens it beside the component, and at the toolbar when no side has room.
 */
export type PickPlace = (typeof PICK_PLACES)[number];

export function isPickPlace(value: unknown): value is PickPlace {
  return PICK_PLACES.some((place) => place === value);
}

/** The side of the component where the machines panel opens. */
export type Side = 'left' | 'right';

/** The component that a pick opened its machine page from. */
export interface PanelAnchor {
  /** The key of the instance whose page the panel shows beside the component. */
  key: string;
  /** The elements of the component, found again on each call. */
  nodes(): ReadonlyArray<Element>;
  side: Side;
}

/** The place of the panel in the CSS px of the frame, as the `left` and `top` of its style. */
export interface Place {
  left: number;
  top: number;
}

/** The space between the component and the panel, in CSS px. */
const GAP = 24;

/** The least space between the panel and the edge of the frame, in CSS px. The max sizes of `.beside` in styles.css use the same 8px. */
const MARGIN = 8;

/**
 * The side of the component where a panel of this width fits in the frame, left first.
 * Undefined when it fits on neither side. All values are in the CSS px of the frame.
 */
export function besideSide(box: Box, frameWidth: number, panelWidth: number): Side | undefined {
  if (box.x - GAP - panelWidth >= MARGIN) {
    return 'left';
  }

  return box.x + box.width + GAP + panelWidth <= frameWidth - MARGIN ? 'right' : undefined;
}

/**
 * The place of the panel on its side of the component, with its top at the top of the component.
 * The panel stays inside the frame, also when the component goes out of the frame or the frame becomes smaller.
 */
export function besidePlace(box: Box, side: Side, frame: Size, panel: Size): Place {
  const left = side === 'left' ? box.x - GAP - panel.width : box.x + box.width + GAP;

  return {
    left: clamp(left, MARGIN, frame.width - MARGIN - panel.width),
    top: clamp(box.y, MARGIN, frame.height - MARGIN - panel.height),
  };
}
