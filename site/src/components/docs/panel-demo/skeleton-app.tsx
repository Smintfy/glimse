'use client';

// A low-fidelity sketch of the checkout demo. It runs the real checkout machine of each adapter,
// so the panel lists the same machines and states, and a preview changes the sketch.

import { useMachineReducer } from 'glimse/reducer';
import { useMachine } from 'glimse/xstate';
import type { ReactNode } from 'react';
import { Crossfade } from '@/components/docs/crossfade';
import { CheckIcon } from '@/components/icons';
import type { Adapter } from '@/content/adapters';
import type { CheckoutEvent, Shipping } from '@/demo/checkout/order';
import { checkoutReducerMachine, initialCheckout } from '@/demo/checkout/reducer/machine';
import type { CheckoutState } from '@/demo/checkout/reducer/machine';
import { checkoutMachine } from '@/demo/checkout/xstate/machine';

export type SkeletonView = 'cart' | 'empty' | 'payment' | 'processing' | 'error' | 'success';

type PrimaryEvent = Extract<CheckoutEvent, { type: 'CONTINUE' | 'PAY' | 'RETRY' | 'RESTORE_ITEMS' }>;

/** What the sketch draws for one state of the machine. */
type Sketch = { view: SkeletonView; shipping: Shipping };

/** The event of the primary button of each view. Processing and success have none. */
const primaryEvents: Record<SkeletonView, PrimaryEvent | undefined> = {
  cart: { type: 'CONTINUE' },
  empty: { type: 'RESTORE_ITEMS' },
  payment: { type: 'PAY' },
  processing: undefined,
  error: { type: 'RETRY' },
  success: undefined,
};

const reducerViews: Record<CheckoutState['step'], SkeletonView> = {
  cart: 'cart',
  emptyCart: 'empty',
  editing: 'payment',
  processing: 'processing',
  error: 'error',
  success: 'success',
};

function ReducerCheckout() {
  const [state, dispatch] = useMachineReducer(checkoutReducerMachine, initialCheckout);

  return <SkeletonCheckout sketch={{ view: reducerViews[state.step], shipping: state.order.shipping }} send={dispatch} />;
}

function XStateCheckout() {
  const [snapshot, send] = useMachine(checkoutMachine);

  function viewOf(): SkeletonView {
    if (snapshot.matches({ payment: 'idle' })) {
      return snapshot.matches({ cart: 'empty' }) ? 'empty' : 'cart';
    }

    if (snapshot.matches({ payment: 'success' })) {
      return 'success';
    }

    if (snapshot.hasTag('busy')) {
      return 'processing';
    }

    return snapshot.matches({ payment: 'error' }) ? 'error' : 'payment';
  }

  return <SkeletonCheckout sketch={{ view: viewOf(), shipping: snapshot.value.shipping }} send={send} />;
}

const checkouts: Record<Adapter, () => ReactNode> = { reducer: ReducerCheckout, xstate: XStateCheckout };

export function SkeletonApp({ adapter }: { adapter: Adapter }) {
  const Checkout = checkouts[adapter];

  return (
    <div className="flex h-full flex-col items-center px-6 pt-16">
      <Checkout />
    </div>
  );
}

const shippingOrder: ReadonlyArray<Shipping> = ['standard', 'express', 'pickup'];

/**
 * The card crossfades when the group of its view changes.
 * Payment, processing and error are one form, so the form does not crossfade into itself.
 */
const viewGroups: Record<SkeletonView, string> = {
  cart: 'cart',
  empty: 'empty',
  payment: 'payment',
  processing: 'payment',
  error: 'payment',
  success: 'success',
};

/** Cart and the payment views have the same heading at the same place, so the heading stays when one changes to the other. */
const withHeading = (view: SkeletonView) => view === 'cart' || viewGroups[view] === 'payment';

function SkeletonCheckout({ sketch, send }: { sketch: Sketch; send: (event: PrimaryEvent) => void }) {
  function body({ view, shipping }: Sketch) {
    const event = primaryEvents[view];
    const press = event && (() => send(event));

    return (
      <div className="grid gap-3">
        {view === 'cart' && <Cart shipping={shipping} onPress={press} />}
        {view === 'empty' && <Empty onPress={press} />}
        {(view === 'payment' || view === 'processing' || view === 'error') && <Payment view={view} onPress={press} />}
        {view === 'success' && <Success />}
      </div>
    );
  }

  return (
    <Crossfade
      data-demo="checkout"
      data-view={sketch.view}
      value={sketch}
      keyOf={({ view }) => (withHeading(view) ? 'heading' : viewGroups[view])}
      pop
      className="w-61 overflow-clip rounded-xl bg-background p-4 shadow-edge"
    >
      {(shown) =>
        withHeading(shown.view) ? (
          <div className="grid gap-3">
            <Heading />
            <Crossfade value={shown} keyOf={({ view }) => viewGroups[view]} pop>
              {body}
            </Crossfade>
          </div>
        ) : (
          body(shown)
        )
      }
    </Crossfade>
  );
}

function Bar({ className = '' }: { className?: string }) {
  return <span className={`block h-2 rounded-full bg-foreground/10 ${className}`} />;
}

function Heading() {
  return <span className="block h-2.5 w-24 rounded-full bg-foreground/25" />;
}

function Total() {
  return (
    <div className="flex items-center justify-between border-t border-foreground/10 pt-3">
      <Bar className="w-10" />
      <span className="block h-2 w-12 rounded-full bg-foreground/25" />
    </div>
  );
}

/**
 * The one real button of a view. The Events demo clicks it.
 * The pointer of the demo cannot set :hover and :active, so the button reads the attributes that the pointer sets.
 */
function Primary({ onPress, outline = false, busy = false }: { onPress?: () => void; outline?: boolean; busy?: boolean }) {
  return (
    <button
      type="button"
      data-demo="primary"
      aria-busy={busy || undefined}
      disabled={!onPress}
      onClick={onPress}
      className={`flex h-7 items-center justify-center rounded-md transition-[scale,background-color] duration-150 ease-out-strong data-demo-active:scale-[0.97] ${outline ? 'border border-foreground/25 data-demo-hover:bg-foreground/5' : 'bg-foreground data-demo-hover:bg-foreground/85'}`}
    >
      <Crossfade blur value={busy} keyOf={String} className="place-items-center">
        {(spinning) =>
          spinning ? (
            <span className="size-3 rounded-full border-[1.5px] border-background/30 border-t-background motion-safe:animate-[spin_0.7s_linear_infinite]" />
          ) : (
            <span className={`block h-1.5 w-16 rounded-full ${outline ? 'bg-foreground/25' : 'bg-background/50'}`} />
          )
        }
      </Crossfade>
    </button>
  );
}

function Cart({ shipping, onPress }: { shipping: Shipping; onPress?: () => void }) {
  return (
    <>
      <div className="grid gap-2">
        {['w-20', 'w-14'].map((width) => (
          <div key={width} className="flex items-center gap-2.5">
            <span className="size-6 rounded-md bg-foreground/10" />
            <Bar className={width} />
            <span className="ml-auto block h-2 w-8 rounded-full bg-foreground/15" />
          </div>
        ))}
      </div>
      <div className="grid gap-1.5">
        {shippingOrder.map((option) => (
          <div
            key={option}
            data-selected={option === shipping || undefined}
            className="flex h-6 items-center gap-2 rounded-md border border-foreground/10 px-2 transition-[border-color] duration-200 ease-out-strong data-selected:border-foreground/70"
          >
            <span className="size-2.5 rounded-full border border-foreground/25 in-data-selected:border-[3px] in-data-selected:border-foreground" />
            <Bar className="w-12" />
          </div>
        ))}
      </div>
      <Total />
      <Primary onPress={onPress} />
    </>
  );
}

function Empty({ onPress }: { onPress?: () => void }) {
  return (
    <div className="grid justify-items-center gap-3 py-4">
      <span className="size-10 rounded-full border-2 border-foreground/20" />
      <div className="grid justify-items-center gap-1.5">
        <span className="block h-2.5 w-20 rounded-full bg-foreground/25" />
        <Bar className="w-28" />
      </div>
      <div className="w-28">
        <Primary outline onPress={onPress} />
      </div>
    </div>
  );
}

function Field({ className = '', failed = false }: { className?: string; failed?: boolean }) {
  return (
    <span
      className={`flex h-7 items-center rounded-md border px-2 transition-[border-color] duration-200 ease-out-strong ${failed ? 'border-destructive' : 'border-foreground/15'} ${className}`}
    >
      <Bar className="w-1/2" />
    </span>
  );
}

function Payment({ view, onPress }: { view: 'payment' | 'processing' | 'error'; onPress?: () => void }) {
  const failed = view === 'error';

  return (
    <>
      <div className={`grid gap-2 transition-opacity duration-200 ease-out-strong ${view === 'processing' ? 'opacity-40' : ''}`}>
        <Field failed={failed} />
        {failed && <span className="block h-1.5 w-28 rounded-full bg-destructive/60 transition-opacity duration-200 ease-out-strong starting:opacity-0" />}
        <div className="grid grid-cols-2 gap-2">
          <Field />
          <Field />
        </div>
      </div>
      <Total />
      <Primary busy={view === 'processing'} onPress={onPress} />
      {failed && <Bar className="mx-auto w-16 transition-opacity duration-200 ease-out-strong starting:opacity-0" />}
    </>
  );
}

function Success() {
  return (
    <div className="grid justify-items-center gap-3 py-2">
      <span className="grid size-10 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <CheckIcon className="size-5" strokeWidth={2.5} />
      </span>
      <div className="grid justify-items-center gap-1.5">
        <span className="block h-2.5 w-24 rounded-full bg-foreground/25" />
        <Bar className="w-32" />
      </div>
      <div className="grid w-full gap-2 border-t border-foreground/10 pt-3">
        {['w-16', 'w-12'].map((width) => (
          <div key={width} className="flex items-center justify-between">
            <Bar className={width} />
            <Bar className="w-8" />
          </div>
        ))}
      </div>
    </div>
  );
}
