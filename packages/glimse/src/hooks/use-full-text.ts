import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent } from 'react';
import { hasKeyboardFocus } from '../utils/focus';
import { scaleOf } from '../utils/scale';
import { isElement } from '../utils/shortcut';

/** The full text of a name that an ellipsis cuts, and its place in the panel. */
export interface FullText {
  text: string;
  left: number;
  /** The tip is over the name, or under it when the name is near the top of the panel. */
  top: number;
  under: boolean;
  maxWidth: number;
}

/** The time that the pointer rests on a cut name before its full text shows. Keyboard focus shows it at once. */
const REST_MS = 400;

/** The space between the tip and the edges of the panel, and the least width that the tip can wrap its text in. */
const INSET = 8;
const LEAST_WIDTH = 200;

/** A name this near to the top of the panel has its tip under it, so that the edge of the panel does not cut the tip. */
const TOP_BAND = 56;

/** The parts that hold one name: a row of a list, of the tree or of the events, a state of the tree, a button, and the header. */
const HOLDER = '[data-full], [data-leaf], [data-group], [data-part="node"], summary, button, header';

/** The element with the `data-full` mark in the part that holds `target`. */
function markOf(target: EventTarget | null): HTMLElement | undefined {
  if (!isElement(target)) {
    return undefined;
  }

  const holder = target.closest<HTMLElement>(HOLDER);

  return (holder?.matches('[data-full]') ? holder : holder?.querySelector<HTMLElement>('[data-full]')) ?? undefined;
}

/**
 * Shows the full text of a name that an ellipsis cuts, when the pointer rests on its row or the keyboard focus is on it.
 * The tip is in the panel and not in the scroll area of the row, so the area does not cut it.
 * Put the handlers on the panel, and mark each element that can be cut with `data-full`.
 */
export function useFullText() {
  const [full, setFull] = useState<FullText>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovered = useRef<HTMLElement>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const shown = full !== undefined;
  // Esc closes the full text that shows, and the overlay gets no Esc for it, which would release the previews.
  useEffect(() => {
    if (!shown) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }

      event.preventDefault();
      hovered.current = undefined;
      setFull(undefined);
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shown]);

  function hide(): void {
    clearTimeout(timer.current);
    hovered.current = undefined;
    setFull(undefined);
  }

  function show(panel: HTMLElement, mark: HTMLElement | undefined, wait: number): void {
    clearTimeout(timer.current);

    if (!mark || mark.scrollWidth <= mark.clientWidth) {
      setFull(undefined);

      return;
    }

    const box = mark.getBoundingClientRect();
    const frame = panel.getBoundingClientRect();
    const scale = scaleOf(panel);
    const width = frame.width / scale;
    const nameLeft = (box.left - frame.left) / scale;
    const nameTop = (box.top - frame.top) / scale;
    // The tip starts at the name. When that leaves too little width for the text, it starts more to the left.
    const left = Math.max(INSET, Math.min(nameLeft, width - INSET - LEAST_WIDTH));
    const under = nameTop < TOP_BAND;

    const next = {
      text: mark.textContent ?? '',
      left,
      top: under ? (box.bottom - frame.top) / scale : nameTop,
      under,
      maxWidth: width - INSET - left,
    };

    if (wait === 0) {
      setFull(next);
    } else {
      timer.current = setTimeout(() => setFull(next), wait);
    }
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      const mark = markOf(event.target);

      if (mark === hovered.current || event.pointerType === 'touch') {
        return;
      }

      hovered.current = mark;
      setFull(undefined);
      show(event.currentTarget, mark, REST_MS);
    },
    onPointerLeave: hide,
    onPointerDown: hide,
    // The row moves under the tip when its area scrolls.
    onScrollCapture: hide,
    onFocus(event: FocusEvent<HTMLElement>): void {
      if (hasKeyboardFocus(event.target)) {
        show(event.currentTarget, markOf(event.target), 0);
      }
    },
    onBlur: hide,
  };

  return { full, handlers };
}
