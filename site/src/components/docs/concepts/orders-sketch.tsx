import { cn } from 'cn';
import type { ReactNode } from 'react';
import type { OrdersView } from './orders';

/**
 * A low-fidelity sketch of the orders component. It draws the parts that the view names.
 * Each size is in `em`, so the font size of the sketch sets its scale. At 16px the card is 144px wide.
 * `button` replaces the sketch of the button, for a figure where the reader clicks it.
 */
export function OrdersSketch({ view, button, className }: { view: OrdersView; button?: ReactNode; className?: string }) {
  return (
    <div
      data-sketch="orders"
      className={cn('grid w-[9em] content-start gap-[0.6em] rounded-[0.7em] bg-background p-[0.8em] text-[16px] shadow-edge', className)}
    >
      <span className="block h-[0.55em] w-[4em] rounded-full bg-foreground/25" />
      {view.list && (
        <div data-part="list" className="grid gap-[0.45em]">
          {['w-[3.4em]', 'w-[2.6em]', 'w-[3em]'].map((width) => (
            <div key={width} className="flex items-center gap-[0.5em]">
              <span className="size-[1em] rounded-[0.25em] bg-foreground/10" />
              <span className={cn('block h-[0.45em] rounded-full bg-foreground/10', width)} />
              <span className="ml-auto block h-[0.45em] w-[1.3em] rounded-full bg-foreground/15" />
            </div>
          ))}
        </div>
      )}
      {view.error && (
        <div data-part="error" className="flex h-[1.5em] items-center gap-[0.4em] rounded-[0.4em] bg-destructive/10 px-[0.5em]">
          <span className="size-[0.5em] shrink-0 rounded-full bg-destructive" />
          <span className="block h-[0.4em] w-[3.6em] rounded-full bg-destructive/60" />
        </div>
      )}
      {view.button !== 'none' &&
        (button ?? (
          <span data-part="button" className="flex h-[1.6em] items-center justify-center rounded-[0.4em] bg-foreground">
            {view.button === 'busy' ? <Spinner /> : <span className="block h-[0.38em] w-[3em] rounded-full bg-background/50" />}
          </span>
        ))}
    </div>
  );
}

/** The spinner of a busy button. It is still for a reader who asks for reduced motion. */
export function Spinner() {
  return (
    <span
      data-part="spinner"
      className="block size-[0.75em] rounded-full border-[0.1em] border-background/30 border-t-background motion-safe:animate-spin"
    />
  );
}
