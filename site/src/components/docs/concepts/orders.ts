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
export type OrdersFlags = { isLoading: boolean; error: boolean; orders: boolean };

const flagNames = ['isLoading', 'error', 'orders'] as const;

export type OrdersFlag = (typeof flagNames)[number];

export const orderFlags: readonly OrdersFlag[] = flagNames;

/** The flags of each state. The other four combinations of the flags are not states. */
export const stateFlags: Record<OrdersState, OrdersFlags> = {
  idle: { isLoading: false, error: false, orders: false },
  loading: { isLoading: true, error: false, orders: false },
  success: { isLoading: false, error: false, orders: true },
  failure: { isLoading: false, error: true, orders: false },
};

/** The state that has these flags, if a state has them. */
export function stateOfFlags(flags: OrdersFlags): OrdersState | undefined {
  return orderStates.find((state) => flagNames.every((name) => stateFlags[state][name] === flags[name]));
}

/**
 * What the flag version of the component shows. Each flag shows its own part, and no rule stops two parts at the same time.
 * The list alone has no button, as in `success`.
 */
export function flagsView({ isLoading, error, orders }: OrdersFlags): OrdersView {
  const button = isLoading ? 'busy' : orders && !error ? 'none' : 'ready';

  return { button, error, list: orders };
}

/** All eight combinations of the flags: the four states in the order of `orderStates`, then the four that are not states. */
export const flagCombinations: readonly OrdersFlags[] = [
  ...orderStates.map((state) => stateFlags[state]),
  { isLoading: true, error: true, orders: false },
  { isLoading: true, error: false, orders: true },
  { isLoading: false, error: true, orders: true },
  { isLoading: true, error: true, orders: true },
];
