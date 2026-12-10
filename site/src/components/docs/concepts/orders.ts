// The orders machine of the Concepts page, as data. The figures of the page draw it, and no figure repeats its rules.

export const orderStates = ['idle', 'loading', 'success', 'failure'] as const;

export type OrdersState = (typeof orderStates)[number];

/** `LOAD` and `RETRY` come from the button of the component. `DONE` and `FAIL` come from the request. */
export type OrdersEvent = 'LOAD' | 'DONE' | 'FAIL' | 'RETRY';

/** The events that each state accepts, and the next state of each one. A state ignores an event that it does not list. */
export const transitions: Record<OrdersState, Partial<Record<OrdersEvent, OrdersState>>> = {
  idle: { LOAD: 'loading' },
  loading: { DONE: 'success', FAIL: 'failure' },
  failure: { RETRY: 'loading' },
  success: {},
};

/** The parts of the orders component that are on the page. */
export type OrdersView = {
  /** `ready` is a button that the user can click. `busy` is a button with a spinner. */
  button: 'ready' | 'busy' | 'none';
  error: boolean;
  list: boolean;
};

/** A machine shows the parts of one state. */
export const stateViews: Record<OrdersState, OrdersView> = {
  idle: { button: 'ready', error: false, list: false },
  loading: { button: 'busy', error: false, list: false },
  success: { button: 'none', error: false, list: true },
  failure: { button: 'ready', error: true, list: false },
};

/** The three flags of the `useState` version of the component. `error` and `orders` are true when the value is set. */
export const orderFlags = ['isLoading', 'error', 'orders'] as const;

export type OrdersFlag = (typeof orderFlags)[number];

export type OrdersFlags = Record<OrdersFlag, boolean>;

/** The state that shows the part of each flag. With no flag set, the component shows `idle`. */
const flagStates: Record<OrdersFlag, OrdersState> = { isLoading: 'loading', error: 'failure', orders: 'success' };

/** The states that the flags show parts of. One state is a real state. Two or more states are not a state. */
export function statesOfFlags(flags: OrdersFlags): Array<OrdersState> {
  const states = orderStates.filter((state) => orderFlags.some((flag) => flags[flag] && flagStates[flag] === state));

  return states.length === 0 ? ['idle'] : states;
}

/**
 * What the flag version of the component shows. Each flag shows its own part, and no rule stops two parts at the same time.
 * The list alone has no button, as in `success`.
 */
export function flagsView({ isLoading, error, orders }: OrdersFlags): OrdersView {
  return { button: isLoading ? 'busy' : orders && !error ? 'none' : 'ready', error, list: orders };
}
