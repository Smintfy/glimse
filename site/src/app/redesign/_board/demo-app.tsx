'use client';

import { cn } from 'cn';
import { LoaderCircleIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { findEntry, shownLeavesOf, type Scene } from '@/app/redesign/_board/scene';

interface DemoAppProps {
  scene: Scene;
  send(instanceKey: string, event: string): void;
}

const instanceKey = 'checkout#1';

const shippings = [
  { leaf: 'shipping.standard', event: 'SHIP_STANDARD', label: 'Standard', price: 'Free' },
  { leaf: 'shipping.express', event: 'SHIP_EXPRESS', label: 'Express', price: '$15.00' },
  { leaf: 'shipping.pickup', event: 'SHIP_PICKUP', label: 'Pickup', price: 'Free' },
] as const;

/**
 * A small app that the checkout machine of the mock scene drives.
 * It shows the previewed state when a preview is on, and its buttons send events, as a real app does.
 */
export function DemoApp({ scene, send }: DemoAppProps) {
  const entry = findEntry(scene, instanceKey);

  if (!entry) return null;
  const shown = shownLeavesOf(scene, entry.instance);
  const previewing = scene.previews[instanceKey] !== undefined;
  const dispatch = (event: string) => () => send(instanceKey, event);

  return (
    <div className="relative w-full max-w-[340px] rounded-2xl bg-card p-5 text-sm shadow-edge" data-kotick-machine="checkout">
      <div className="flex items-baseline justify-between">
        <h3 className="m-0 text-base">Checkout</h3>
        <span className="text-xs text-muted-foreground">{previewing ? 'Preview: events are blocked' : 'Live'}</span>
      </div>

      <Row label="Cart">
        {shown.includes('cart.empty') ? (
          <>
            <span className="text-muted-foreground">The cart is empty</span>
            <Button variant="outline" size="xs" onClick={dispatch('RESTORE_ITEMS')}>
              Restore
            </Button>
          </>
        ) : (
          <>
            <span>Linen tote × 2, Canvas pouch</span>
            <Button variant="outline" size="xs" onClick={dispatch('REMOVE_ITEMS')}>
              Remove
            </Button>
          </>
        )}
      </Row>

      <div className="mt-4 grid gap-1.5">
        <span className="text-xs text-muted-foreground">Shipping</span>
        {shippings.map(({ leaf, event, label, price }) => (
          <button
            key={leaf}
            type="button"
            onClick={dispatch(event)}
            className={cn(
              'flex h-9 items-center justify-between rounded-lg px-3 text-left shadow-hairline hover:bg-hover',
              shown.includes(leaf) && 'text-foreground shadow-[0_0_0_1.5px_var(--foreground)]',
            )}
          >
            {label}
            <span className="text-muted-foreground">{price}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 border-t pt-4">
        <Payment shown={shown} dispatch={dispatch} />
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-4 grid gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex min-h-7 items-center justify-between gap-3">{children}</div>
    </div>
  );
}

function Payment({ shown, dispatch }: { shown: readonly string[]; dispatch(event: string): () => void }) {
  if (shown.includes('payment.processing')) {
    return (
      <Button className="w-full" disabled>
        <LoaderCircleIcon className="animate-spin" aria-hidden />
        Processing
      </Button>
    );
  }

  if (shown.includes('payment.error')) {
    return (
      <div className="grid gap-3">
        <p className="m-0 text-destructive">The card was declined.</p>
        <div className="flex gap-2">
          <Button className="grow" onClick={dispatch('RETRY')}>
            Retry
          </Button>
          <Button variant="outline" onClick={dispatch('START_OVER')}>
            Start over
          </Button>
        </div>
      </div>
    );
  }

  if (shown.includes('payment.success')) {
    return (
      <div className="grid gap-3">
        <p className="m-0 text-foreground">Paid. The receipt is rcpt_123.</p>
        <Button variant="outline" onClick={dispatch('START_OVER')}>
          Start over
        </Button>
      </div>
    );
  }

  if (shown.some((leaf) => leaf.startsWith('payment.editing'))) {
    return <p className="m-0 text-muted-foreground">The card form is open.</p>;
  }

  return (
    <Button className="w-full" onClick={dispatch('PAY')}>
      Pay $60.00
    </Button>
  );
}
