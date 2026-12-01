'use client';

import { cn } from 'cn';
import type { KeyboardEvent, ReactNode, Ref } from 'react';
import type { Actions, Scene, View } from '@/app/redesign/_board/scene';
import s from './slate.module.css';

export interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
}

interface TipProps {
  label: ReactNode;
  /** The shortcut of the control. */
  keys?: string;
  align?: 'start' | 'center' | 'end';
  side?: 'above' | 'below' | 'left' | 'right';
  /** Shows the tooltip without a pointer. */
  open?: boolean;
  tone?: 'danger';
}

/** A tooltip of the element before it. CSS shows it after the pointer rests on its host. */
export function Tip({ label, keys, align = 'center', side = 'above', open = false, tone }: TipProps) {
  return (
    <span className={s.tip} role="tooltip" data-align={align} data-side={side} data-open={open || undefined} data-tone={tone}>
      {label}
      {keys !== undefined && <kbd>{keys}</kbd>}
    </span>
  );
}

export type GlyphKind = 'live' | 'live-hidden' | 'requested' | 'filled';

/** The sign of a state: a dot for the live state, a target for a previewed state. */
export function Glyph({ kind }: { kind: GlyphKind | undefined }) {
  return <span className={s.glyph} data-kind={kind} />;
}

export type MarkKind = 'recorded' | 'fixture';

/** The sign of a context that a preview can use: a circle for a recording, a diamond for a fixture. */
export function Mark({ kind, used = false }: { kind: MarkKind; used?: boolean }) {
  return <span className={s.mark} data-kind={kind} data-used={used || undefined} />;
}

interface NoteProps {
  tone?: 'warn';
  icon: ReactNode;
  children: ReactNode;
}

export function Note({ tone, icon, children }: NoteProps) {
  return (
    <p className={s.note} data-tone={tone}>
      {icon}
      <span>{children}</span>
    </p>
  );
}

interface ScrollerProps {
  scrollerRef?: Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}

/** A scroll area with its own thumbs. Under a toolbar, it has a line at its top while the content is scrolled. */
export function Scroller({ scrollerRef, className, children }: ScrollerProps) {
  return (
    <div className={s.scrollArea}>
      <div ref={scrollerRef} className={cn(s.scroller, className)}>
        {children}
      </div>
      <span className={s.scrollEdge} />
      <span className={s.scrollThumb} />
      <span className={s.scrollThumbX} />
    </div>
  );
}

/** Moves the focus through the rows of a list with the arrow keys, Home and End. */
export function moveFocus(event: KeyboardEvent<HTMLElement>, selector: string): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey) return;
  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const index = rows.findIndex((row) => row === document.activeElement);
  const last = rows.length - 1;

  const next =
    event.key === 'Home' || (event.metaKey && event.key === 'ArrowUp')
      ? 0
      : event.key === 'End' || (event.metaKey && event.key === 'ArrowDown')
        ? last
        : event.key === 'ArrowDown'
          ? Math.min(index + 1, last)
          : event.key === 'ArrowUp'
            ? Math.max(index - 1, 0)
            : undefined;

  if (next === undefined || rows.length === 0) return;
  event.preventDefault();
  rows[next].focus();
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
