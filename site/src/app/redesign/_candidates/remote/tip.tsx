'use client';

import { cn } from 'cn';
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import type { View } from '@/app/redesign/_board/scene';
import s from './remote.module.css';

interface HintedProps {
  view: View;
  /** The name of the tooltip, which `view.tooltip` holds while the tooltip shows. */
  target: string;
  label: ReactNode;
  keys?: string;
  align?: 'start' | 'center' | 'end';
  /** `bar` is the side of the bar where the popovers open. */
  side?: 'bar' | 'above' | 'below' | 'left' | 'right';
  tone?: 'danger';
  /** The tooltip stays hidden, as the tooltips of the bar do while a popover is open. */
  quiet?: boolean;
  /** The tooltip shows with no pointer, as the status of a copy action does. */
  open?: boolean;
  className?: string;
  children: ReactNode;
}

/** A control with its tooltip. The host takes the pointer, so the tooltip shows for a control that is off too. */
export function Hinted({ view, target, label, keys, align = 'center', side = 'above', tone, quiet = false, open = false, className, children }: HintedProps) {
  return (
    <span className={cn(s.host, className)} data-tip={target}>
      {children}
      <span
        className={s.tip}
        role="tooltip"
        data-align={align}
        data-side={side}
        data-tone={tone}
        data-open={open || (!quiet && view.tooltip === target) || undefined}
      >
        {label}
        {keys !== undefined && <kbd>{keys}</kbd>}
      </span>
    </span>
  );
}

function targetOf(node: EventTarget | null): string | undefined {
  return node instanceof Element ? node.closest<HTMLElement>('[data-tip]')?.dataset.tip : undefined;
}

/** The time that the pointer rests on a control before its tooltip shows. */
const REST_MS = 500;

/** After a tooltip hides, the next one shows with no delay for this time, so a pass over the bar reads fast. */
const WARM_MS = 400;

/**
 * Shows the tooltip of the control under the pointer, or of the control that has keyboard focus.
 * Put the handlers on an element that holds every `Hinted` host.
 */
export function useTooltips() {
  const [shown, setShown] = useState<string>();
  // The handlers read these between renders.
  const visible = useRef<string>(undefined);
  const hovered = useRef<string>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const warmUntil = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function show(target: string | undefined): void {
    clearTimeout(timer.current);

    if (target === undefined && visible.current !== undefined) warmUntil.current = performance.now() + WARM_MS;
    visible.current = target;
    setShown(target);
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      const target = targetOf(event.target);

      if (target === hovered.current || event.pointerType === 'touch') return;
      hovered.current = target;
      clearTimeout(timer.current);
      const warm = visible.current !== undefined || performance.now() < warmUntil.current;

      if (target === undefined || warm) show(target);
      else timer.current = setTimeout(() => show(target), REST_MS);
    },
    onPointerLeave(): void {
      hovered.current = undefined;
      show(undefined);
    },
    // A press is the answer to the tooltip. The tooltip goes, and the next one waits again.
    onPointerDown(): void {
      show(undefined);
      warmUntil.current = 0;
    },
    onFocus(event: FocusEvent<HTMLElement>): void {
      if (event.target.matches(':focus-visible')) show(targetOf(event.target));
    },
    onBlur(): void {
      show(undefined);
    },
  };

  return { shown, handlers };
}
