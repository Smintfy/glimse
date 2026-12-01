'use client';

import { cn } from 'cn';
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import type { View } from '@/app/redesign/_board/scene';
import s from './dock.module.css';

interface TipProps {
  label: ReactNode;
  /** The shortcut of the control. */
  keys?: string;
  align?: 'start' | 'center' | 'end';
  /** `away` is the side of the bar where the panel opens. */
  side?: 'above' | 'below' | 'left' | 'right' | 'away';
  tone?: 'danger';
  open: boolean;
  style?: CSSProperties;
}

export function Tip({ label, keys, align = 'center', side = 'above', tone, open, style }: TipProps) {
  return (
    <span className={s.tip} role="tooltip" data-align={align} data-side={side} data-tone={tone} data-open={open || undefined} style={style}>
      {label}
      {keys !== undefined && <kbd>{keys}</kbd>}
    </span>
  );
}

interface HintedProps extends Omit<TipProps, 'open'> {
  view: View;
  /** The name of the tooltip, which `view.tooltip` holds while the tooltip shows. */
  target: string;
  /** The tooltip shows with no pointer, as the status of a copy action does. */
  open?: boolean;
  className?: string;
  children: ReactNode;
}

/** A control with its tooltip. The host takes the pointer, so the tooltip shows for a control that is off too. */
export function Hinted({ view, target, open = false, className, children, ...tip }: HintedProps) {
  return (
    <span className={cn(s.host, className)} data-tip={target}>
      {children}
      <Tip {...tip} open={open || view.tooltip === target} />
    </span>
  );
}

function targetOf(node: EventTarget | null): string | undefined {
  return node instanceof Element ? node.closest<HTMLElement>('[data-tip]')?.dataset.tip : undefined;
}

/** The time that the pointer rests on a control before its tooltip shows. */
const REST_MS = 400;

/** After a tooltip hides, the next one shows at once for this time, so a pass over the bar reads fast. */
const WARM_MS = 400;

/**
 * Shows the tooltip of the control under the pointer, or of the control that has keyboard focus.
 * The first tooltip waits and fades in. The next ones show at once, with no fade.
 * Put the handlers on an element that holds every host.
 */
export function useTooltips() {
  const [state, setState] = useState<{ shown: string | undefined; instant: boolean }>({ shown: undefined, instant: false });
  // The handlers read these between renders.
  const visible = useRef<string>(undefined);
  const hovered = useRef<string>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const warmUntil = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function show(target: string | undefined, instant: boolean): void {
    clearTimeout(timer.current);

    if (target === undefined && visible.current !== undefined) warmUntil.current = performance.now() + WARM_MS;
    visible.current = target;
    setState({ shown: target, instant });
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      const target = targetOf(event.target);

      if (target === hovered.current || event.pointerType === 'touch') return;
      hovered.current = target;
      clearTimeout(timer.current);
      const warm = visible.current !== undefined || performance.now() < warmUntil.current;

      if (target === undefined || warm) show(target, warm);
      else timer.current = setTimeout(() => show(target, false), REST_MS);
    },
    onPointerLeave(): void {
      hovered.current = undefined;
      show(undefined, false);
    },
    // A press is the answer to the tooltip. The tooltip goes, and the next one waits again.
    onPointerDown(): void {
      show(undefined, true);
      warmUntil.current = 0;
    },
    onFocus(event: FocusEvent<HTMLElement>): void {
      if (event.target.matches(':focus-visible')) show(targetOf(event.target), true);
    },
    onBlur(): void {
      show(undefined, true);
    },
  };

  return { ...state, handlers };
}
