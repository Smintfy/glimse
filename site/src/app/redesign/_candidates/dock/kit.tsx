'use client';

import { cn } from 'cn';
import { useEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { Actions, Scene, View } from '@/app/redesign/_board/scene';
import type { LabelParts } from './model';
import s from './dock.module.css';

export interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
}

/** A small number in a chip. `label` says what it counts, for a screen reader. */
export function Count({ value, label }: { value: number; label?: string }) {
  return (
    <span className={s.count}>
      {value}
      {label !== undefined && <span className={s.srOnly}> {label}</span>}
    </span>
  );
}

/**
 * The label of an instance: its name, and its number after it when its machine has more than one instance.
 * It is one part, so the label has the same form in a row, in a sentence and in a header.
 */
export function InstanceLabel({ name, ordinal }: LabelParts) {
  return (
    <span className={s.instanceLabel}>
      <span className={s.instanceLabelName} data-full>
        {name}
      </span>
      {ordinal !== undefined && (
        <>
          {/* A real space, so that copied text and a screen reader have `toast 2`. In a row the gap of the label is the space that shows. */}{' '}
          <span className={s.ordinal}>{ordinal}</span>
        </>
      )}
    </span>
  );
}

/** `live` is the state that the machine is in. `hidden` is a live state that a preview covers. `preview` is a state that the user previews. */
export type DotKind = 'live' | 'hidden' | 'preview';

export function Dot({ kind }: { kind: DotKind | undefined }) {
  return <span className={s.dot} data-kind={kind} />;
}

interface MarkProps {
  letter: 'R' | 'F';
  /** The mark is the source of the preview of its row. */
  used?: boolean;
}

/** The sign of a context that a preview can use: R for a recording, F for a fixture. */
export function Mark({ letter, used = false }: MarkProps) {
  return (
    <span className={s.mark} data-used={used || undefined}>
      {letter}
      <span className={s.srOnly}>{letter === 'R' ? 'ecording' : 'ixture'}</span>
    </span>
  );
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

interface EmptyProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

export function Empty({ icon, title, children }: EmptyProps) {
  return (
    <div className={s.empty}>
      {icon}
      <h3 className={s.emptyTitle}>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

/** The least height of the thumb, and its distance from the ends of the scroll area, in px. */
const THUMB_LEAST = 24;
const THUMB_INSET = 4;

interface ScrollerProps {
  scrollerRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  children: ReactNode;
}

/**
 * A scroll area with a thumb of its own, which is over the content.
 * The scrollbar of the system takes width from the rows in a browser that draws it, so the area hides that scrollbar.
 */
export function Scroller({ scrollerRef, className, children }: ScrollerProps) {
  const own = useRef<HTMLDivElement>(null);
  const ref = scrollerRef ?? own;
  const thumbRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scroller = ref.current;
    const thumb = thumbRef.current;

    if (!scroller || !thumb) return;

    function sync(): void {
      if (!scroller || !thumb) return;
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const over = scrollHeight - clientHeight;

      if (over <= 0) {
        thumb.hidden = true;

        return;
      }

      const track = clientHeight - THUMB_INSET * 2;
      const size = Math.max(THUMB_LEAST, (clientHeight / scrollHeight) * track);
      thumb.hidden = false;
      thumb.style.height = `${size}px`;
      thumb.style.transform = `translateY(${THUMB_INSET + (scrollTop / over) * (track - size)}px)`;
    }

    sync();
    scroller.addEventListener('scroll', sync, { passive: true });
    const observer = new ResizeObserver(sync);
    observer.observe(scroller);

    for (const child of scroller.children) observer.observe(child);

    return () => {
      scroller.removeEventListener('scroll', sync);
      observer.disconnect();
    };
  }, [ref]);

  return (
    <div className={s.scrollArea}>
      <div ref={ref} className={cn(s.scroller, className)}>
        {children}
      </div>
      <span ref={thumbRef} className={s.thumb} hidden />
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
