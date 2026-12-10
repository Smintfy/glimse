'use client';

// A low-fidelity sketch of a dashboard. Each card that loads data and the invite dialog run their own reducer machine,
// so the Pick tool frames each of them, and a preview changes only that part of the sketch.

import { useMachineReducer } from 'glimse/reducer';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Crossfade } from '@/components/docs/crossfade';
import { CheckIcon, CircleAlertIcon } from '@/components/icons';
import { activityMachine, initialActivity, initialInvite, initialOrders, initialRevenue, inviteMachine, ordersMachine, revenueMachine } from './dashboard-machines';
import type { Activity, Bar as ChartBar, CardState, InviteState, Order } from './dashboard-machines';

/**
 * The columns of the dashboard below the stat tiles.
 * The panel covers the second column, until the demo moves the toolbar to the other side to show the cards behind it.
 */
const columns = 'grid grid-cols-[minmax(0,1fr)_15rem] gap-3';

/** The scale of the dashboard. At its full size, the dashboard looks too large beside the panel, which is at 0.8. */
const SCALE = 0.9;

export function DashboardApp() {
  return (
    // The dashboard is its own stacking context, so the scrim of the dialog stays below the panel.
    <div
      className="relative isolate flex origin-top-left flex-col gap-3 p-13"
      style={{ width: `${100 / SCALE}%`, height: `${100 / SCALE}%`, transform: `scale(${SCALE})` }}
    >
      <header className="flex h-7 items-center gap-2.5">
        <span className="block h-3 w-28 rounded-full bg-foreground/25" />
        <span className="ml-6 block h-2 w-10 rounded-full bg-foreground/25" />
        <Bar className="w-10" />
        <Bar className="w-10" />
        <span className="ml-auto flex h-7 w-32 items-center rounded-full border border-foreground/15 px-3">
          <Bar className="w-12" />
        </span>
        <span className="size-7 rounded-full bg-foreground/15" />
        <Invite />
      </header>
      <div className="grid grid-cols-4 gap-3">
        {['w-12', 'w-16', 'w-10', 'w-14'].map((width) => (
          <div key={width} className="grid gap-2 rounded-lg bg-background p-3 shadow-edge">
            <Bar className="w-10" />
            <span className={`block h-3 rounded-full bg-foreground/25 ${width}`} />
          </div>
        ))}
      </div>
      <div className={`min-h-0 flex-1 ${columns}`}>
        <div className="flex min-h-0 flex-col gap-3">
          <Revenue />
          <Orders />
        </div>
        <div className="flex min-h-0 flex-col gap-3">
          <Share />
          <Feed />
        </div>
      </div>
    </div>
  );
}

/** A card with a ring chart. It has no machine. */
function Share() {
  return (
    <div className="flex h-36 shrink-0 flex-col gap-3 rounded-xl bg-background p-3 shadow-edge">
      <Heading />
      <div className="flex flex-1 items-center gap-4">
        <span className="size-16 shrink-0 rounded-full border-[10px] border-foreground/10 border-t-foreground/50 border-r-foreground/25" />
        <div className="grid flex-1 gap-2.5">
          {['w-20', 'w-14', 'w-16'].map((width) => (
            <div key={width} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full bg-foreground/25" />
              <Bar className={width} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Bar({ className = '' }: { className?: string }) {
  return <span className={`block h-2 rounded-full bg-foreground/10 ${className}`} />;
}

function Heading({ className = 'w-20' }: { className?: string }) {
  return <span className={`block h-2.5 shrink-0 rounded-full bg-foreground/25 ${className}`} />;
}

/** A card of the dashboard. The body draws the state of its machine, and the heading stays in each state. */
function Card<Item>({
  name,
  state,
  className = '',
  ready,
  loading,
  onRetry,
}: {
  name: 'revenue' | 'orders' | 'activity';
  state: CardState<Item>;
  className?: string;
  ready: (items: ReadonlyArray<Item>) => ReactNode;
  loading: ReactNode;
  onRetry: () => void;
}) {
  return (
    <div data-demo={name} data-view={state.status} className={`flex flex-col gap-3 rounded-xl bg-background p-3 shadow-edge ${className}`}>
      <Heading />
      {/* The row and the column are minmax(0, 1fr), so the body fills the card and can be smaller than its content, as a flex body with min-h-0 can. */}
      <Crossfade
        value={state}
        keyOf={(shown) => shown.status}
        className="min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]"
      >
        {(shown) => (
          <>
            {shown.status === 'ready' && ready(shown.items)}
            {shown.status === 'loading' && <div className="flex min-h-0 flex-1 flex-col motion-safe:animate-pulse">{loading}</div>}
            {shown.status === 'empty' && <Empty />}
            {shown.status === 'error' && <Failed onRetry={onRetry} />}
          </>
        )}
      </Crossfade>
    </div>
  );
}

function Empty() {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-2">
      <span className="size-7 rounded-lg border-2 border-dashed border-foreground/20" />
      <Bar className="w-16" />
      <Bar className="w-10" />
    </div>
  );
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-2">
      <CircleAlertIcon className="size-5 text-destructive" strokeWidth={2.25} />
      <span className="block h-1.5 w-16 rounded-full bg-destructive/60" />
      <button type="button" aria-label="Retry" onClick={onRetry} className="flex h-5 w-12 items-center justify-center rounded-md border border-foreground/25">
        <span className="block h-1 w-6 rounded-full bg-foreground/25" />
      </button>
    </div>
  );
}

function Revenue() {
  const [state, dispatch] = useMachineReducer(revenueMachine, initialRevenue);

  return (
    <Card
      name="revenue"
      state={state}
      className="h-36 shrink-0"
      onRetry={() => dispatch({ type: 'RETRY' })}
      ready={(bars: ReadonlyArray<ChartBar>) => (
        <div className="flex flex-1 items-end gap-1.5 border-b border-foreground/10">
          {bars.map((height, index) => (
            // The bars of the chart never change order.
            <span key={index} className="flex-1 rounded-t-sm bg-foreground/20 last:bg-foreground/50" style={{ height: `${height * 100}%` }} />
          ))}
        </div>
      )}
      loading={
        <div className="flex flex-1 items-end gap-1.5">
          {Array.from({ length: 12 }, (_, index) => (
            <span key={index} className="h-1/2 flex-1 rounded-t-sm bg-foreground/[0.07]" />
          ))}
        </div>
      }
    />
  );
}

function Orders() {
  const [state, dispatch] = useMachineReducer(ordersMachine, initialOrders);

  return (
    <Card
      name="orders"
      state={state}
      className="min-h-0 flex-1"
      onRetry={() => dispatch({ type: 'RETRY' })}
      ready={(orders: ReadonlyArray<Order>) => (
        <div className="grid gap-2.5">
          {orders.map((order) => (
            <div key={order.id} className="flex items-center gap-2">
              <span className="size-4 shrink-0 rounded bg-foreground/10" />
              <Bar className="w-24" />
              <Bar className="ml-4 w-12" />
              <span
                className={`ml-auto block h-2 w-6 shrink-0 rounded-full ${order.paid ? 'bg-emerald-500/40' : 'bg-amber-500/40'}`}
              />
              <span className="block h-2 shrink-0 rounded-full bg-foreground/20" style={{ width: `${order.amount * 32}px` }} />
            </div>
          ))}
        </div>
      )}
      loading={
        <div className="grid gap-2.5">
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index} className="block h-4 rounded bg-foreground/[0.07]" />
          ))}
        </div>
      }
    />
  );
}

const activityDots: Record<Activity['kind'], string> = {
  order: 'bg-foreground/40',
  invite: 'bg-sky-500/60',
  refund: 'bg-amber-500/60',
};

function Feed() {
  const [state, dispatch] = useMachineReducer(activityMachine, initialActivity);

  return (
    <Card
      name="activity"
      state={state}
      className="min-h-0 flex-1"
      onRetry={() => dispatch({ type: 'RETRY' })}
      ready={(items: ReadonlyArray<Activity>) => (
        <div className="grid gap-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-start gap-2">
              <span className={`mt-0.5 size-2 shrink-0 rounded-full ${activityDots[item.kind]}`} />
              <div className="grid flex-1 gap-1">
                <Bar className="w-4/5" />
                <span className="block h-1.5 w-1/2 rounded-full bg-foreground/[0.07]" />
              </div>
            </div>
          ))}
        </div>
      )}
      loading={
        <div className="grid gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="size-2 shrink-0 rounded-full bg-foreground/[0.07]" />
              <span className="block h-4 flex-1 rounded bg-foreground/[0.07]" />
            </div>
          ))}
        </div>
      }
    />
  );
}

type InviteFace = Exclude<InviteState['status'], 'closed'>;

/** The Invite button and its dialog. The dialog covers the app pane, so this component has no position of its own. */
function Invite() {
  const [state, dispatch] = useMachineReducer(inviteMachine, initialInvite);
  const { status } = state;
  // The closed dialog keeps the face of its last open state, so a failed form does not change to a clean form while it fades out.
  const [face, setFace] = useState<InviteFace>('open');

  if (status !== 'closed' && status !== face) {
    setFace(status);
  }

  const open = status !== 'closed' || undefined;

  return (
    <div data-demo="invite" data-view={status}>
      <button
        type="button"
        aria-label="Invite"
        onClick={() => dispatch({ type: 'OPEN' })}
        className="flex h-7 items-center gap-1.5 rounded-full bg-foreground px-3"
      >
        <span className="size-2 rounded-full bg-background/60" />
        <span className="block h-1.5 w-8 rounded-full bg-background/50" />
      </button>
      {/* The closed dialog stays mounted, so it can fade out. */}
      {/* The Pick tool reads elementsFromPoint, so the closed scrim is hidden and lets the pointer through at once. */}
      {/* Only the open scrim has a backdrop blur, because a hidden backdrop filter still changes how Chrome draws the dashboard. */}
      <div
        data-open={open}
        className="pointer-events-none invisible absolute inset-0 z-10 grid place-items-center bg-card/70 opacity-0 transition-[opacity,visibility,backdrop-filter] duration-150 ease-out-strong data-open:pointer-events-auto data-open:visible data-open:opacity-100 data-open:backdrop-blur-xs data-open:duration-250"
      >
        {/* When the dialog opens, the panel covers the left side of the app. The dialog moves right by half of its width above w-40, so it gets wider only on the right. */}
        {/* Only its padding goes under the panel. */}
        {/* The open dialog has no scale and not scale 1, because Chrome draws the edges of an element with a scale a little differently. */}
        <div
          data-demo="dialog"
          data-open={open}
          className="invisible grid w-52 translate-x-6 gap-3 rounded-xl bg-background p-4 opacity-0 shadow-edge transition-[opacity,scale,visibility] duration-150 ease-out-strong not-data-open:scale-[0.96] data-open:visible data-open:opacity-100 data-open:duration-250"
        >
          {face === 'sent' ? (
            <div className="grid justify-items-center gap-3 py-1">
              <span className="grid size-10 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckIcon className="size-5" strokeWidth={2.5} />
              </span>
              <div className="grid justify-items-center gap-1.5">
                <Heading className="w-20" />
                <Bar className="w-24" />
              </div>
              <DialogButton onPress={() => dispatch({ type: 'CLOSE' })} />
            </div>
          ) : (
            <>
              <div className="grid gap-1.5">
                <Heading className="w-20" />
                <Bar className="w-28" />
              </div>
              <div className={`grid gap-1.5 transition-opacity duration-200 ease-out-strong ${face === 'sending' ? 'opacity-40' : ''}`}>
                <span
                  className={`flex h-7 items-center rounded-md border px-2 transition-[border-color] duration-200 ease-out-strong ${face === 'failed' ? 'border-destructive' : 'border-foreground/15'}`}
                >
                  <Bar className="w-1/2" />
                </span>
                {face === 'failed' && (
                  <span className="block h-1.5 w-20 rounded-full bg-destructive/60 transition-opacity duration-200 ease-out-strong starting:opacity-0" />
                )}
              </div>
              <div className="flex justify-end gap-2">
                <DialogButton outline onPress={() => dispatch({ type: 'CLOSE' })} />
                <DialogButton busy={face === 'sending'} onPress={() => dispatch({ type: 'SEND' })} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function DialogButton({ onPress, outline = false, busy = false }: { onPress: () => void; outline?: boolean; busy?: boolean }) {
  return (
    <button
      type="button"
      aria-busy={busy || undefined}
      onClick={onPress}
      className={`flex h-7 w-14 items-center justify-center rounded-md ${outline ? 'border border-foreground/25' : 'bg-foreground'}`}
    >
      <Crossfade blur value={busy} keyOf={String} className="place-items-center">
        {(spinning) =>
          spinning ? (
            <span className="size-3 rounded-full border-[1.5px] border-background/30 border-t-background motion-safe:animate-[spin_0.7s_linear_infinite]" />
          ) : (
            <span className={`block h-1.5 w-8 rounded-full ${outline ? 'bg-foreground/25' : 'bg-background/50'}`} />
          )
        }
      </Crossfade>
    </button>
  );
}
