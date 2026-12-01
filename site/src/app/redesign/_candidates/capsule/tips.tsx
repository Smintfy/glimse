'use client';

import { useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import type { Corner } from '@/app/redesign/_board/scene';
import s from './capsule.module.css';

/** How long the pointer rests on a control before its tooltip shows. */
const REST_MS = 450;

/** After a tooltip hides, the tooltip of the next control shows at once for this long. */
const WARM_MS = 500;

/** Between a control and its tooltip. */
const GAP = 8;

/** Between a tooltip and the edge of the panel. */
const EDGE = 6;

export interface ForcedTip {
  /** The `data-tip-id` of the control. */
  id: string;
  /** Replaces the label of the control. The status of a copy action uses it. */
  label?: string;
}

interface Shown {
  target: HTMLElement;
  label: string;
  keys: string | undefined;
  /** The tooltip shows with no fade: it follows another tooltip, or it is a status. */
  instant: boolean;
}

interface TipOptions {
  /** The box that the tooltips stay in. They are positioned from its top left corner. */
  frame: RefObject<HTMLElement | null>;
  forced: ForcedTip | undefined;
  /** The closed pill has no room inside, so its tooltips are beside it. */
  outside: boolean;
  corner: Corner;
}

function targetOf(node: EventTarget | null): HTMLElement | undefined {
  return node instanceof Element ? (node.closest<HTMLElement>('[data-tip]') ?? undefined) : undefined;
}

function read(target: HTMLElement, instant: boolean, label = target.dataset.tip): Shown | undefined {
  if (label === undefined || label === '') return undefined;

  // The label repeats the text of the control, so it helps only while that text is cut.
  if (target.dataset.tipWhen === 'clipped' && target.scrollWidth <= target.clientWidth) return undefined;

  return { target, label, keys: target.dataset.keys, instant };
}

function place(element: HTMLElement, frame: HTMLElement, target: HTMLElement, { outside, corner }: Pick<TipOptions, 'outside' | 'corner'>): void {
  const within = frame.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  // A row is as wide as the panel. Its tooltip is at the end of the row, so that it does not cover the names of the rows above.
  const anchored = target.dataset.tipAlign === 'end' ? box.right - within.left - width - GAP : box.left + box.width / 2 - within.left - width / 2;
  let left = Math.max(EDGE, Math.min(anchored, within.width - width - EDGE));
  let top = box.top - within.top - height - GAP;

  if (outside) {
    // The pill is in a corner of the window, so the tooltip can pass only its far end.
    left = corner.endsWith('right') ? Math.min(anchored, within.width - width) : Math.max(anchored, 0);
    top = corner.startsWith('top') ? within.height + GAP : -height - GAP;
  } else if (top < EDGE) {
    top = box.bottom - within.top + GAP;
  }

  element.style.left = `${Math.round(left)}px`;
  element.style.top = `${Math.round(top)}px`;
}

/**
 * One tooltip for all the controls of the overlay.
 * A control names its tooltip with `data-tip`, its shortcut with `data-keys`, and itself with `data-tip-id`.
 * The tooltip is outside the scroll areas, so none of them cuts it.
 */
export function useTips({ frame, forced, outside, corner }: TipOptions) {
  const [hovered, setHovered] = useState<Shown>();
  const [pinned, setPinned] = useState<Shown>();
  const tip = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const over = useRef<HTMLElement>(undefined);
  const hiddenAt = useRef(0);
  const forcedId = forced?.id;
  const forcedLabel = forced?.label;

  useLayoutEffect(() => {
    const target = forcedId === undefined ? null : frame.current?.querySelector<HTMLElement>(`[data-tip-id="${forcedId}"]`);

    setPinned(target ? read(target, true, forcedLabel) : undefined);
  }, [frame, forcedId, forcedLabel]);

  const shown = pinned ?? hovered;

  useLayoutEffect(() => {
    if (!shown || !tip.current || !frame.current) return;

    if (shown.target.isConnected) {
      place(tip.current, frame.current, shown.target, { outside, corner });

      return;
    }

    // The control is gone: a drawer closed, or the page changed.
    setHovered(undefined);
    setPinned(undefined);
  });

  function hide(): void {
    clearTimeout(timer.current);

    if (hovered) hiddenAt.current = Date.now();
    setHovered(undefined);
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      if (event.pointerType === 'touch') return;
      const target = targetOf(event.target);

      if (target === over.current) return;
      over.current = target;
      clearTimeout(timer.current);

      if (!target) {
        hide();

        return;
      }

      if (hovered || Date.now() - hiddenAt.current < WARM_MS) setHovered(read(target, true));
      else timer.current = setTimeout(() => setHovered(read(target, false)), REST_MS);
    },
    onPointerOut(event: PointerEvent<HTMLElement>): void {
      const next = event.relatedTarget;

      if (next instanceof Node && event.currentTarget.contains(next)) return;
      over.current = undefined;
      hide();
    },
    // The control stays the one under the pointer, so its tooltip does not come back after the click.
    onPointerDown: hide,
    onFocus(event: FocusEvent<HTMLElement>): void {
      const target = targetOf(event.target);

      if (target && event.target.matches(':focus-visible')) setHovered(read(target, true));
    },
    onBlur(): void {
      if (over.current === undefined) hide();
    },
    onScrollCapture: hide,
  };

  const element: ReactNode = shown && (
    <span ref={tip} className={s.tip} role="tooltip" data-instant={shown.instant || undefined}>
      {shown.label}
      {shown.keys !== undefined && <kbd>{shown.keys}</kbd>}
    </span>
  );

  return { handlers, element, hide };
}
