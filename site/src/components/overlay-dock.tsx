'use client';

import { cn } from '@/lib/utils';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';

type OverlayDockProps = Omit<ComponentProps<'div'>, 'ref'> & { overlay: (dock: HTMLDivElement) => ReactNode };

/**
 * Keeps an overlay in a box of the page. The overlay is `position: fixed`, and the transform makes the dock its containing block.
 * `contain: layout` does that too, but then WebKit does not paint the overlay again after the page scrolls, so the overlay shows an old picture.
 */
export function OverlayDock({ overlay, className, children, ...props }: OverlayDockProps) {
  const [dock, setDock] = useState<HTMLDivElement | null>(null);

  return (
    <div ref={setDock} className={cn('[translate:0]', className)} {...props}>
      {children}
      {dock && overlay(dock)}
    </div>
  );
}
