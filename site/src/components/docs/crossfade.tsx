'use client';

import { useState } from 'react';
import type { ComponentProps, ReactNode, TransitionEvent } from 'react';

type Item<T> = { key: string; value: T };

/** Each item is a flex column that fills the cell, so a child with `flex-1` fills the item. */
const ITEM = 'flex flex-col [grid-area:1/1]';

const ENTER = 'transition-[opacity,translate] starting:translate-y-1 starting:opacity-0';
const ENTER_BLUR = 'transition-[opacity,filter,translate] starting:translate-y-1 starting:opacity-0 starting:blur-xs motion-reduce:starting:blur-none';
const ENTER_TIMING = 'delay-50 duration-350 ease-out-strong motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:starting:translate-y-0';
const LEAVE = 'transition-[opacity,translate] -translate-y-0.5 opacity-0 starting:translate-y-0 starting:opacity-100';
const LEAVE_BLUR = 'transition-[opacity,filter,translate] -translate-y-0.5 opacity-0 blur-[2px] starting:translate-y-0 starting:opacity-100 starting:blur-none';

/**
 * Shows `children(value)` in a one-cell grid, and crossfades to a new item when `keyOf(value)` changes.
 * The leaving item stays in the same cell and goes out quickly, and the new item comes in a little after it.
 * A small vertical movement hides the overlap of the two items.
 * `blur` adds a small blur to it. Use it only on text and small icons, because a blur on a large part looks wrong.
 * The current item comes first in DOM order, so a query finds its elements before the elements of the leaving item.
 * `pop` gives the leaving item no space in the cell, so the grid gets the height of the new item in the same frame.
 * A taller leaving item then goes out of the grid, so clip it on the grid or on a parent of the grid.
 */
export function Crossfade<T>({
  value,
  keyOf,
  children,
  blur = false,
  pop = false,
  className = '',
  ...props
}: Omit<ComponentProps<'div'>, 'children'> & {
  value: T;
  keyOf: (value: T) => string;
  children: (value: T) => ReactNode;
  blur?: boolean;
  pop?: boolean;
}) {
  const key = keyOf(value);
  const [last, setLast] = useState<Item<T>>({ key, value });
  const [leaving, setLeaving] = useState<Item<T>>();
  // The first item shows with no animation when the page loads. Only a new key comes in with a fade.
  const [changed, setChanged] = useState(false);

  // The last value stays fresh, so the leaving item shows the last face of its key and not the first.
  if (value !== last.value) {
    setLast({ key, value });

    if (key !== last.key) {
      setLeaving(last);
      setChanged(true);
    }
  }

  // The leaving item is removed when its fade ends.
  // A fade that stops before its end also removes it, so an invisible item does not keep its space in the cell.
  // A child can end an opacity transition of its own, and the event bubbles.
  function end(event: TransitionEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget && event.propertyName === 'opacity') {
      setLeaving(undefined);
    }
  }

  return (
    <div {...props} className={`grid ${pop ? 'relative' : ''} ${className}`}>
      <div
        key={key}
        className={changed ? `${ITEM} ${blur ? ENTER_BLUR : ENTER} ${ENTER_TIMING}` : ITEM}
      >
        {children(value)}
      </div>
      {leaving && (
        // The leaving item keeps its key, so React keeps its element and the fade starts from what shows.
        // A new element would start the starting styles and the animations inside it again.
        // React moves the element when two keys change places quickly, and a moved element is new to CSS.
        // So the starting style is the visible item.
        <div
          key={leaving.key}
          inert
          aria-hidden
          className={`${ITEM} ${pop ? 'absolute inset-x-0 top-0' : ''} ${blur ? LEAVE_BLUR : LEAVE} pointer-events-none duration-200 ease-out motion-reduce:hidden`}
          onTransitionEnd={end}
          onTransitionCancel={end}
        >
          {children(leaving.value)}
        </div>
      )}
    </div>
  );
}
