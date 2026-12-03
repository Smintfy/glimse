import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';

/**
 * The frame of a docs figure: a card for the drawing, and a caption below it.
 * `footer` replaces the caption with other content under the card. The other props go to the `<figure>`.
 */
export function Figure({
  caption,
  footer,
  className,
  children,
  ...props
}: { caption?: string; footer?: ReactNode; className?: string; children: ReactNode } & Omit<
  ComponentProps<'figure'>,
  'className' | 'children'
>) {
  return (
    <figure className="not-prose my-6" {...props}>
      <div className={cn('rounded-2xl bg-card shadow-edge', className)}>{children}</div>
      {caption !== undefined && <figcaption className="mt-3 text-center text-xs text-muted-foreground">{caption}</figcaption>}
      {footer}
    </figure>
  );
}
