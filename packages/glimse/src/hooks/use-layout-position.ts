import { useState } from 'react';
import type { RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import type { Position } from '../types';
import { isSlot } from '../utils/position';
import type { Placement } from '../utils/position';
import { cornerIn } from '../utils/snap';

/**
 * The position whose layout the toolbar and the panel have: the slot, or the corner of the frame that a free toolbar is in.
 * The frame can be shorter than it was at the drop: the developer tools open, or a later visit has a smaller window.
 * So the hook reads the height of the frame again each time it changes, and a free toolbar keeps its panel on the side with room.
 * Where the page has no ResizeObserver or no layout, a free toolbar has the layout of the corner of its drop.
 */
export function useLayoutPosition(rootRef: RefObject<HTMLElement | null>, placement: Placement): Position {
  const free = !isSlot(placement);
  const [frameHeight, setFrameHeight] = useState(0);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const Observer = window.ResizeObserver;

    if (!free || !root || !Observer) {
      return;
    }

    const read = (): void => setFrameHeight(root.offsetHeight);
    // Before the first paint, so a spot from a larger window never shows its panel on the side with no room.
    read();
    const observer = new Observer(read);
    observer.observe(root);

    return () => observer.disconnect();
  }, [rootRef, free]);

  if (isSlot(placement)) {
    return placement;
  }

  return frameHeight > 0 ? cornerIn(placement, frameHeight) : placement.corner;
}
