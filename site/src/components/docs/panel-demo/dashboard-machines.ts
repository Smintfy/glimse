// The machines of the dashboard sketch: one for each card that loads data, and one for the invite dialog.

import { defineFixtures, defineReducerMachine } from 'glimse/reducer';
import type { CompleteFixtures } from 'glimse/reducer';
import { dashboardIds } from './demos';

export type CardState<Item> =
  | { status: 'loading' }
  | { status: 'ready'; items: ReadonlyArray<Item> }
  | { status: 'empty' }
  | { status: 'error'; message: string };

type CardEvent<Item> =
  | { type: 'LOADED'; items: ReadonlyArray<Item> }
  | { type: 'FAILED'; message: string }
  | { type: 'REFRESH' }
  | { type: 'RETRY' };

/** A card that loads a list. A list with no items is `empty`. */
function defineCard<Item>(id: string) {
  return defineReducerMachine<CardState<Item>, CardEvent<Item>>()({
    id,
    discriminant: 'status',
    states: {
      loading: {
        on: {
          LOADED: (_state, event) => (event.items.length === 0 ? { status: 'empty' } : { status: 'ready', items: event.items }),
          FAILED: (_state, event) => ({ status: 'error', message: event.message }),
        },
      },
      ready: { on: { REFRESH: () => ({ status: 'loading' }) } },
      empty: { on: { REFRESH: () => ({ status: 'loading' }) } },
      error: { on: { RETRY: () => ({ status: 'loading' }) } },
    },
  });
}

/** The height of a bar of the chart, as a fraction of the plot. */
export type Bar = number;

export type Order = { id: string; amount: number; paid: boolean };

export type Activity = { id: string; kind: 'order' | 'invite' | 'refund' };

export const revenueMachine = defineCard<Bar>(dashboardIds.revenue);
export const ordersMachine = defineCard<Order>(dashboardIds.orders);
export const activityMachine = defineCard<Activity>(dashboardIds.activity);

const bars: ReadonlyArray<Bar> = [0.45, 0.62, 0.38, 0.7, 0.55, 0.82, 0.66, 0.9, 0.58, 0.74, 0.95, 0.8];

const orders: ReadonlyArray<Order> = [
  { id: 'ord_1041', amount: 0.8, paid: true },
  { id: 'ord_1040', amount: 0.5, paid: false },
  { id: 'ord_1039', amount: 0.65, paid: true },
  { id: 'ord_1038', amount: 0.4, paid: true },
];

const activity: ReadonlyArray<Activity> = [
  { id: 'act_1', kind: 'order' },
  { id: 'act_2', kind: 'invite' },
  { id: 'act_3', kind: 'refund' },
  { id: 'act_4', kind: 'order' },
];

export const initialRevenue: CardState<Bar> = { status: 'ready', items: bars };
export const initialOrders: CardState<Order> = { status: 'ready', items: orders };
export const initialActivity: CardState<Activity> = { status: 'ready', items: activity };

export type InviteState =
  | { status: 'closed' }
  | { status: 'open' }
  | { status: 'sending' }
  | { status: 'sent' }
  | { status: 'failed'; message: string };

type InviteEvent =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'SEND' }
  | { type: 'SENT' }
  | { type: 'FAILED'; message: string };

export const inviteMachine = defineReducerMachine<InviteState, InviteEvent>()({
  id: dashboardIds.invite,
  discriminant: 'status',
  states: {
    closed: { on: { OPEN: () => ({ status: 'open' }) } },
    open: { on: { SEND: () => ({ status: 'sending' }), CLOSE: () => ({ status: 'closed' }) } },
    sending: {
      on: { SENT: () => ({ status: 'sent' }), FAILED: (_state, event) => ({ status: 'failed', message: event.message }) },
    },
    sent: { on: { CLOSE: () => ({ status: 'closed' }) } },
    failed: { on: { SEND: () => ({ status: 'sending' }), CLOSE: () => ({ status: 'closed' }) } },
  },
});

export const initialInvite: InviteState = { status: 'closed' };

export const dashboardFixtures = [
  defineFixtures(revenueMachine, {
    loading: { status: 'loading' },
    ready: initialRevenue,
    empty: { status: 'empty' },
    error: { status: 'error', message: 'The revenue service timed out' },
  } satisfies CompleteFixtures<typeof revenueMachine>),
  defineFixtures(ordersMachine, {
    loading: { status: 'loading' },
    ready: initialOrders,
    empty: { status: 'empty' },
    error: { status: 'error', message: 'Could not load the orders' },
  } satisfies CompleteFixtures<typeof ordersMachine>),
  defineFixtures(activityMachine, {
    loading: { status: 'loading' },
    ready: initialActivity,
    empty: { status: 'empty' },
    error: { status: 'error', message: 'Could not load the activity' },
  } satisfies CompleteFixtures<typeof activityMachine>),
  defineFixtures(inviteMachine, {
    closed: { status: 'closed' },
    open: { status: 'open' },
    sending: { status: 'sending' },
    sent: { status: 'sent' },
    failed: { status: 'failed', message: 'The address is not valid' },
  } satisfies CompleteFixtures<typeof inviteMachine>),
];
