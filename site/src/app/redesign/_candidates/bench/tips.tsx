'use client';

// The tooltips of the panel.
// A tooltip of a row cannot be a child of the row, because the column that scrolls would cut it.
// So one layer on the root shows the tooltip of the element that the pointer rests on, and places it with a measurement.

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import s from './bench.module.css';

const SIDES = ['above', 'below', 'left', 'right'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

type Side = (typeof SIDES)[number];

type Align = (typeof ALIGNS)[number];

interface TipOptions {
  /** The target of `view.tooltip` that shows this tooltip without a pointer. */
  id?: string;
  /** The shortcut of the control. */
  keys?: string;
  side?: Side;
  align?: Align;
  /** The tooltip shows only while the text of the element is cut. */
  whenCut?: boolean;
}

/** The attributes that give an element a tooltip. */
export function tip(label: string, { id, keys, side = 'above', align = 'center', whenCut = false }: TipOptions = {}) {
  return {
    'data-tip': label,
    'data-tip-id': id,
    'data-tip-keys': keys,
    'data-tip-side': side,
    'data-tip-align': align,
    'data-tip-when-cut': whenCut ? '' : undefined,
  };
}

interface Shown {
  host: HTMLElement;
  label: string;
  keys: string | undefined;
  side: Side;
  align: Align;
  /** A tooltip was open a moment ago, so this one does not fade in. */
  warm: boolean;
}

/** How long the pointer rests on an element before its tooltip shows. */
const REST_MS = 450;

/** After a tooltip hides, the next one shows at once for this long. */
const WARM_MS = 300;

const GAP = 6;

/** The least distance from a tooltip to the edge of the panel. */
const MARGIN = 4;

function isCut(host: HTMLElement): boolean {
  const text = host.querySelector<HTMLElement>('[data-tip-cut]') ?? host;

  return text.scrollWidth > text.clientWidth;
}

function read(host: HTMLElement, warm: boolean): Shown | undefined {
  const { tip: label, tipKeys, tipSide, tipAlign, tipWhenCut } = host.dataset;

  if (label === undefined || (tipWhenCut !== undefined && !isCut(host))) return undefined;

  return {
    host,
    label,
    keys: tipKeys,
    side: SIDES.find((side) => side === tipSide) ?? 'above',
    align: ALIGNS.find((align) => align === tipAlign) ?? 'center',
    warm,
  };
}

function hostOf(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('[data-tip]') : null;
}

/** The top left corner of the tooltip, in the coordinates of the window. A tooltip of the panel stays in the panel. */
function place(size: DOMRect, host: DOMRect, bounds: DOMRect | undefined, { side, align }: Pick<Shown, 'side' | 'align'>) {
  if (side === 'left' || side === 'right') {
    return {
      x: side === 'left' ? host.left - GAP - size.width : host.right + GAP,
      y: host.top + (host.height - size.height) / 2,
    };
  }

  const starts = { start: host.left, center: host.left + (host.width - size.width) / 2, end: host.right - size.width };
  const above = host.top - GAP - size.height;
  const below = host.bottom + GAP;

  if (!bounds) return { x: starts[align], y: side === 'above' ? above : below };
  const fitsAbove = above >= bounds.top + MARGIN;
  const fitsBelow = below + size.height <= bounds.bottom - MARGIN;
  const wantsAbove = side === 'above' ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove;

  return {
    x: Math.min(Math.max(starts[align], bounds.left + MARGIN), bounds.right - MARGIN - size.width),
    y: wantsAbove ? above : below,
  };
}

interface TipsProps {
  root: RefObject<HTMLDivElement | null>;
  /** The id of the tooltip that shows without a pointer. */
  forced: string | undefined;
}

export function Tips({ root, forced }: TipsProps) {
  const [shown, setShown] = useState<Shown>();
  const bubble = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = root.current;

    if (!element) return;
    let host: HTMLElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let open = false;
    let hiddenAt = -Infinity;

    function disarm(): void {
      clearTimeout(timer);
      host = null;

      if (!open) return;
      open = false;
      hiddenAt = performance.now();
      setShown(undefined);
    }

    function arm(next: HTMLElement | null): void {
      if (next === host) return;
      disarm();

      if (!next) return;
      host = next;
      const warm = performance.now() - hiddenAt < WARM_MS;

      timer = setTimeout(
        () => {
          const tooltip = read(next, warm);

          open = tooltip !== undefined;
          setShown(tooltip);
        },
        warm ? 0 : REST_MS,
      );
    }

    function onPointerOut(event: PointerEvent): void {
      if (!(event.relatedTarget instanceof Node) || !element?.contains(event.relatedTarget)) disarm();
    }

    function onFocusIn(event: FocusEvent): void {
      if (event.target instanceof Element && event.target.matches(':focus-visible')) arm(hostOf(event.target));
    }

    const onPointerOver = (event: PointerEvent) => arm(hostOf(event.target));
    const controller = new AbortController();
    const { signal } = controller;

    element.addEventListener('pointerover', onPointerOver, { signal });
    element.addEventListener('pointerout', onPointerOut, { signal });
    element.addEventListener('focusin', onFocusIn, { signal });

    // A press, a key or a scroll is the answer to the tooltip, so the tooltip goes.
    for (const type of ['pointerdown', 'focusout', 'keydown'] as const) element.addEventListener(type, disarm, { signal });

    element.addEventListener('scroll', disarm, { signal, capture: true });

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [root]);

  // Not a layout effect: React sets the ref of the root after the layout effects of its children.
  useEffect(() => {
    if (forced === undefined) return;
    const host = root.current?.querySelector<HTMLElement>(`[data-tip-id="${CSS.escape(forced)}"]`);

    if (host) setShown(read(host, true));

    return () => setShown(undefined);
  }, [root, forced]);

  useLayoutEffect(() => {
    const element = root.current;
    const node = bubble.current;

    if (!shown || !element || !node) return;
    const origin = element.getBoundingClientRect();
    const bounds = shown.host.closest('[data-tip-bounds]')?.getBoundingClientRect();
    const { x, y } = place(node.getBoundingClientRect(), shown.host.getBoundingClientRect(), bounds, shown);

    node.style.translate = `${Math.round(x - origin.left)}px ${Math.round(y - origin.top)}px`;
  }, [root, shown]);

  if (!shown) return null;

  return (
    <span ref={bubble} className={s.tip} role="tooltip" data-warm={shown.warm || undefined}>
      {shown.label}
      {shown.keys !== undefined && <kbd>{shown.keys}</kbd>}
    </span>
  );
}
