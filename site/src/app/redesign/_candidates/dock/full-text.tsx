'use client';

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from 'react';
import s from './dock.module.css';

interface Full {
  text: string;
  left: number;
  /** The tip is over the element, or under it when the element is near the top of the panel. */
  top: number;
  under: boolean;
  maxWidth: number;
}

/** The time that the pointer rests on a cut name before its full text shows. Keyboard focus shows it at once. */
const REST_MS = 400;

/** The space between the tip and the edges of the panel, and the least width that the tip can wrap its text in. */
const INSET = 8;
const LEAST_WIDTH = 200;

/** The element with the `data-full` mark in the row, the header or the button that holds `target`. */
function markOf(target: EventTarget | null): HTMLElement | undefined {
  if (!(target instanceof Element)) return undefined;
  const holder = target.closest<HTMLElement>('[data-full], button, header');

  return (holder?.matches('[data-full]') ? holder : holder?.querySelector<HTMLElement>('[data-full]')) ?? undefined;
}

/**
 * Shows the full text of a name that an ellipsis cuts, when the pointer rests on its row or the keyboard focus is on it.
 * The tip is in the panel and not in the scroll area of the row, so the area does not cut it.
 * Put the handlers on the panel, and mark each element that can be cut with `data-full`.
 */
export function useFullText(panelRef: RefObject<HTMLElement | null>) {
  const [full, setFull] = useState<Full>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovered = useRef<HTMLElement>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function hide(): void {
    clearTimeout(timer.current);
    hovered.current = undefined;
    setFull(undefined);
  }

  function show(mark: HTMLElement | undefined, wait: number): void {
    clearTimeout(timer.current);
    const panel = panelRef.current;

    if (!panel || !mark || mark.scrollWidth <= mark.clientWidth) {
      setFull(undefined);

      return;
    }

    const box = mark.getBoundingClientRect();
    const frame = panel.getBoundingClientRect();
    // The tip starts at the name. When that leaves too little width for the text, it starts more to the left.
    const left = Math.max(INSET, Math.min(box.left - frame.left, frame.width - INSET - LEAST_WIDTH));
    const under = box.top - frame.top < 56;
    const next = { text: mark.textContent ?? '', left, top: (under ? box.bottom : box.top) - frame.top, under, maxWidth: frame.width - INSET - left };

    if (wait === 0) setFull(next);
    else timer.current = setTimeout(() => setFull(next), wait);
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      const mark = markOf(event.target);

      if (mark === hovered.current || event.pointerType === 'touch') return;
      hovered.current = mark;
      setFull(undefined);
      show(mark, REST_MS);
    },
    onPointerLeave: hide,
    onPointerDown: hide,
    // The row moves under the tip when its area scrolls.
    onScrollCapture: hide,
    onFocus(event: FocusEvent<HTMLElement>): void {
      if (event.target.matches(':focus-visible')) show(markOf(event.target), 0);
    },
    onBlur: hide,
  };

  const tip = full && (
    <span
      className={s.fullText}
      role="tooltip"
      data-under={full.under || undefined}
      style={{ left: full.left, top: full.top, maxWidth: full.maxWidth }}
    >
      {full.text}
    </span>
  );

  return { tip, handlers };
}
