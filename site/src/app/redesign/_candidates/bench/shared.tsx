'use client';

import { cn } from 'cn';
import type { ReactNode, Ref, UIEvent } from 'react';
import { AlertIcon, LockIcon } from '@/app/redesign/_board/icons';
import type { Actions, Scene, View } from '@/app/redesign/_board/scene';
import s from './bench.module.css';

export interface Shared {
  scene: Scene;
  view: View;
  act: Actions;
}

/** The narrow layout is a container query, so the styles know which layout is on, and the code asks them. */
export function isNarrow(element: Element): boolean {
  const panel = element.closest(`.${s.panel}`);

  return panel !== null && getComputedStyle(panel).getPropertyValue('--layout').trim() === 'narrow';
}

function markScrolled(event: UIEvent<HTMLDivElement>): void {
  event.currentTarget.toggleAttribute('data-scrolled', event.currentTarget.scrollTop > 0);
}

interface ScrollerProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}

/** The part of a column that scrolls. While it is scrolled, the head of the column casts a shadow on it. */
export function Scroller({ ref, className, children }: ScrollerProps) {
  return (
    <div ref={ref} className={cn(s.scroller, className)} onScroll={markScrolled}>
      {children}
    </div>
  );
}

/** What a column says while it has nothing to list. */
export function Hint({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={s.hint}>
      <p className={s.hintTitle}>{title}</p>
      {children !== undefined && <p>{children}</p>}
    </div>
  );
}

export function Note({ tone, children }: { tone: 'warn' | 'lock'; children: ReactNode }) {
  return (
    <p className={s.note} data-tone={tone}>
      {tone === 'warn' ? <AlertIcon size={14} /> : <LockIcon size={14} />}
      <span>{children}</span>
    </p>
  );
}
