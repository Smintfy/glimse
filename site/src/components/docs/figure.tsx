import { cn } from 'cn';
import type { ReactNode } from 'react';

/** The frame of a docs figure: a card for the drawing, and a caption below it. */
export function Figure({ caption, className, children }: { caption?: string; className?: string; children: ReactNode }) {
  return (
    <figure className="not-prose my-6">
      <div className={cn('rounded-2xl bg-card shadow-edge', className)}>{children}</div>
      {caption !== undefined && <figcaption className="mt-3 text-center text-xs text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
