'use client';

import { type ComponentProps, type ReactNode, type TransitionEvent, useState } from 'react';

type Item<T> = { key: string; value: T };

/** Each item is a flex column that fills the cell, so a child with `flex-1` fills the item. */
const ITEM = 'flex flex-col [grid-area:1/1]';

/**
 * Shows `children(value)` in a one-cell grid, and crossfades to a new item when `keyOf(value)` changes.
 * The leaving item stays in the same cell and goes out quickly, and the new item comes in a little after it.
 * A small blur and a small vertical movement hide the overlap of the two items.
 * The current item comes first in DOM order, so a query finds its elements before the elements of the leaving item.
 */
export function Crossfade<T>({
  value,
  keyOf,
  children,
  className = '',
  ...props
}: Omit<ComponentProps<'div'>, 'children'> & { value: T; keyOf(value: T): string; children(value: T): ReactNode }) {
  const key = keyOf(value);
  const [last, setLast] = useState<Item<T>>({ key, value });
  const [leaving, setLeaving] = useState<Item<T>>();

  // The last value stays fresh, so the leaving item shows the last face of its key and not the first.
  if (value !== last.value) {
    setLast({ key, value });

    if (key !== last.key) setLeaving(last);
  }

  // The leaving item is removed when its fade ends.
  // A fade that stops before its end also removes it, so an invisible item does not keep its space in the cell.
  // A child can end an opacity transition of its own, and the event bubbles.
  function end(event: TransitionEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget && event.propertyName === 'opacity') setLeaving(undefined);
  }

  return (
    <div {...props} className={`grid ${className}`}>
      <div
        key={key}
        className={`${ITEM} transition-[opacity,filter,translate] delay-50 duration-350 ease-out-strong starting:translate-y-1 starting:opacity-0 starting:blur-xs motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:starting:translate-y-0 motion-reduce:starting:blur-none`}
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
          className={`${ITEM} pointer-events-none -translate-y-0.5 opacity-0 blur-[2px] transition-[opacity,filter,translate] duration-200 ease-out starting:translate-y-0 starting:opacity-100 starting:blur-none motion-reduce:hidden`}
          onTransitionEnd={end}
          onTransitionCancel={end}
        >
          {children(leaving.value)}
        </div>
      )}
    </div>
  );
}
