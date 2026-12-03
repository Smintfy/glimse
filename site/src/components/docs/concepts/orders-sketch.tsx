import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { Crossfade } from '@/components/docs/crossfade';
import type { OrdersView } from './orders';

/**
 * A low-fidelity sketch of the orders component. It draws the parts that the view names.
 * Each size is in `em`, so the font size of the sketch sets its scale. At 16px the card is 144px wide.
 * `button` replaces the sketch of the button, for a figure where the reader clicks it.
 * The heading stays, and the parts below it crossfade when a different set of parts shows.
 * A change of the button from its label to its spinner keeps the same parts, so only the face of the button changes.
 */
export function OrdersSketch({ view, button, className }: { view: OrdersView; button?: ReactNode; className?: string }) {
  return (
    <div
      data-sketch="orders"
      className={cn('grid w-[9em] content-start gap-[0.6em] rounded-[0.7em] bg-background p-[0.8em] text-[16px] shadow-edge', className)}
    >
      <span className="block h-[0.55em] w-[4em] rounded-full bg-foreground/25" />
      {/* The button is in the value, so the leaving parts keep their own button. */}
      <Crossfade value={{ view, button }} keyOf={(shown) => `${shown.view.button !== 'none'}:${shown.view.error}:${shown.view.list}`}>
        {(shown) => (
          <div className="grid gap-[0.6em]">
            {shown.view.list && (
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
            {shown.view.error && (
              <div data-part="error" className="flex h-[1.5em] items-center gap-[0.4em] rounded-[0.4em] bg-destructive/10 px-[0.5em]">
                <span className="size-[0.5em] shrink-0 rounded-full bg-destructive" />
                <span className="block h-[0.4em] w-[3.6em] rounded-full bg-destructive/60" />
              </div>
            )}
            {shown.view.button !== 'none' &&
              (shown.button ?? (
                <span data-part="button" className="flex h-[1.6em] items-center justify-center rounded-[0.4em] bg-foreground">
                  <ButtonFace busy={shown.view.button === 'busy'} />
                </span>
              ))}
          </div>
        )}
      </Crossfade>
    </div>
  );
}

/**
 * The label or the spinner of a button. A change between the two crossfades inside the button, and the button stays.
 * With no label, the face is the bar of a low-fidelity label.
 */
export function ButtonFace({ busy, label }: { busy: boolean; label?: string }) {
  return (
    <Crossfade blur value={{ busy, label }} keyOf={(face) => (face.busy ? 'busy' : `label:${face.label ?? ''}`)} className="place-items-center">
      {(face) => {
        if (face.busy) {
          return <Spinner />;
        }

        if (face.label === undefined) {
          return <span className="block h-[0.38em] w-[3em] rounded-full bg-background/50" />;
        }

        return <span className="text-[11px]">{face.label}</span>;
      }}
    </Crossfade>
  );
}

/** The spinner of a busy button. It is still for a reader who asks for reduced motion. */
export function Spinner() {
  return (
    <span
      data-part="spinner"
      className="block size-[0.75em] rounded-full border-[0.1em] border-background/30 border-t-background motion-safe:animate-[spin_0.7s_linear_infinite]"
    />
  );
}
