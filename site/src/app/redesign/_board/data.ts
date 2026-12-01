// The made-up machines of the redesign board. The checkout machine has the states of the checkout demo of the docs.

import {
  special,
  type Instance,
  type Json,
  type JsonObject,
  type LeafData,
  type LogEntry,
  type Machine,
  type Preview,
  type Scene,
  type StateNode,
} from '@/app/redesign/_board/scene';

function leaf(id: string, type: 'atomic' | 'final' = 'atomic'): StateNode {
  return { id, key: id.slice(id.lastIndexOf('.') + 1), type, children: [] };
}

function group(id: string, children: StateNode[], type: 'compound' | 'parallel' = 'compound'): StateNode {
  return { id, key: id.slice(id.lastIndexOf('.') + 1), type, children };
}

function instance(machineId: string, ordinal: number, active: string[], context: Json, label?: string): Instance {
  return {
    key: `${machineId}#${ordinal}`,
    label: `${label ?? machineId} · ${ordinal}`,
    labelled: label !== undefined,
    active,
    context,
  };
}

const items: Json = [
  { id: 'sku_1', name: 'Linen tote', price: 2400, qty: 2 },
  { id: 'sku_2', name: 'Canvas pouch', price: 1200, qty: 1 },
];

const emptyCard: JsonObject = { number: '', expiry: '', cvc: '' };
const filledCard: JsonObject = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' };
const order: JsonObject = { items, card: emptyCard };
const withCard: JsonObject = { items, card: filledCard };
const declined: JsonObject = { items, card: { ...filledCard, number: '4000 0000 0000 0002' }, error: 'Card declined' };
const noFunds: JsonObject = { items, card: { ...filledCard, number: '4000 0000 0000 9995' }, error: 'Insufficient funds' };

export const checkout: Machine = {
  id: 'checkout',
  adapter: 'xstate',
  parallel: true,
  nodes: [
    group('cart', [leaf('cart.filled'), leaf('cart.empty')]),
    group('shipping', [leaf('shipping.standard'), leaf('shipping.express'), leaf('shipping.pickup')]),
    group('payment', [
      leaf('payment.idle'),
      group('payment.editing', [leaf('payment.editing.incomplete'), leaf('payment.editing.complete')]),
      leaf('payment.processing'),
      leaf('payment.error'),
      leaf('payment.success', 'final'),
    ]),
  ],
  data: {
    'cart.filled': { recorded: order, fixture: order },
    'cart.empty': { fixture: { items: [], card: emptyCard } },
    'shipping.standard': { recorded: order, fixture: order },
    'payment.idle': { recorded: order, fixture: order },
    'payment.editing.incomplete': { fixture: order },
    'payment.editing.complete': { fixture: withCard },
    'payment.processing': { fixture: withCard },
    'payment.error': { recorded: noFunds, fixture: declined },
    'payment.success': { fixture: { ...withCard, receiptId: 'rcpt_123' } },
  },
  instances: [instance('checkout', 1, ['cart.filled', 'shipping.standard', 'payment.idle'], order)],
};

const account: JsonObject = { name: 'Ada Lovelace', role: 'designer', workspace: 'Seal Labs', invites: [] };

export const onboarding: Machine = {
  id: 'onboarding',
  adapter: 'xstate',
  parallel: false,
  nodes: [
    leaf('profile'),
    leaf('role'),
    group('workspace', [leaf('workspace.editing'), leaf('workspace.creating'), leaf('workspace.failed')]),
    leaf('invite'),
    leaf('done', 'final'),
  ],
  data: {
    profile: { recorded: { ...account, role: null, workspace: '' }, fixture: { ...account, role: null, workspace: '' } },
    role: { recorded: { ...account, workspace: '' }, fixture: { ...account, workspace: '' } },
    'workspace.editing': { fixture: account },
    'workspace.creating': { fixture: account },
    'workspace.failed': { fixture: { ...account, error: 'The name is taken' } },
    done: { fixture: { ...account, invites: ['grace@seal.dev'] } },
  },
  instances: [instance('onboarding', 1, ['role'], { ...account, workspace: '' })],
};

const toastOf = (phase: string, id: string, message: string): JsonObject => ({ phase, id, message, timeout: 4000 });

const toastData = {
  entering: { fixture: toastOf('entering', 'toast_1', 'Saved') },
  visible: { recorded: toastOf('visible', 'toast_17', 'Order saved'), fixture: toastOf('visible', 'toast_1', 'Saved') },
  leaving: { fixture: toastOf('leaving', 'toast_1', 'Saved') },
} satisfies Record<string, LeafData>;

const toastNodes = [leaf('entering'), leaf('visible'), leaf('leaving')];

export const toast: Machine = {
  id: 'toast',
  adapter: 'reducer',
  parallel: false,
  nodes: toastNodes,
  data: toastData,
  instances: [
    instance('toast', 1, ['visible'], toastOf('visible', 'toast_17', 'Order saved')),
    instance('toast', 2, ['visible'], toastOf('visible', 'toast_18', 'Card declined')),
    instance('toast', 3, ['entering'], toastOf('entering', 'toast_19', 'Copied')),
  ],
};

export const cardForm: Machine = {
  id: 'card-form',
  adapter: 'xstate',
  parallel: false,
  nodes: [leaf('pristine'), leaf('dirty'), leaf('invalid'), leaf('valid')],
  data: { pristine: { recorded: emptyCard } },
  instances: [{ ...instance('card-form', 1, ['pristine'], emptyCard), parentKey: 'checkout#1' }],
};

const everyType: JsonObject = {
  query: 'linen tote',
  page: 2,
  ratio: 0.618,
  exact: false,
  cursor: null,
  filter: special('undefined'),
  startedAt: special('Date 2026-11-30T14:02:11.482Z'),
  onResult: special('ƒ onResult()'),
  worker: special('ActorRef(search-worker)'),
  tags: [],
  facets: {},
  results: [
    { id: 'sku_1', score: 0.92 },
    { id: 'sku_2', score: 0.71 },
  ],
  self: special('[Circular]'),
  note: 'A long string does not wrap. The view scrolls sideways to show the end of it.',
};

export const search: Machine = {
  id: 'search',
  adapter: 'xstate',
  parallel: false,
  nodes: [leaf('idle'), leaf('typing'), leaf('loading'), leaf('results'), leaf('empty'), leaf('error')],
  data: {
    idle: { recorded: { ...everyType, query: '', results: [] } },
    typing: { recorded: everyType },
    loading: { recorded: everyType },
    results: { recorded: everyType, fixture: everyType },
    empty: { fixture: { ...everyType, results: [] } },
  },
  instances: [instance('search', 1, ['results'], everyType, 'Header search')],
};

export const billing: Machine = {
  id: 'subscription-billing-reconciliation',
  adapter: 'xstate',
  parallel: false,
  nodes: [leaf('idle'), leaf('syncing'), leaf('conflict'), leaf('resolved', 'final')],
  data: { idle: { recorded: { plan: 'team', seats: 8 } } },
  instances: [instance('subscription-billing-reconciliation', 1, ['idle'], { plan: 'team', seats: 8 })],
};

const stepOf = (step: string, extra: JsonObject = {}): JsonObject => ({ step, order: { items, shipping: 'standard' }, ...extra });

export const checkoutReducer: Machine = {
  id: 'checkout-reducer',
  adapter: 'reducer',
  parallel: false,
  nodes: [leaf('cart'), leaf('emptyCart'), leaf('editing'), leaf('processing'), leaf('error'), leaf('success', 'final')],
  data: {
    cart: { recorded: stepOf('cart'), fixture: stepOf('cart') },
    emptyCart: { fixture: { step: 'emptyCart', order: { items: [], shipping: 'standard' } } },
    editing: { fixture: stepOf('editing', { card: emptyCard }) },
    processing: { fixture: stepOf('processing', { card: filledCard }) },
    error: { fixture: stepOf('error', { card: filledCard, message: 'Card declined' }) },
  },
  instances: [instance('checkout-reducer', 1, ['cart'], stepOf('cart'))],
};

/** An actor whose logic has no states, such as a promise actor that `connect()` registered. */
export const stateless: Machine = {
  id: 'analytics',
  adapter: 'xstate',
  parallel: false,
  nodes: [],
  data: {},
  instances: [instance('analytics', 1, [], { queued: 3, endpoint: '/api/events' })],
};

const startedAt = Date.UTC(2026, 10, 30, 14, 2, 11, 482);
const shownDuringError = ['payment.error', 'cart.filled', 'shipping.standard'];

function sent(seconds: number, instanceKey: string, type: string, leaves: string[], payload: JsonObject = {}): LogEntry {
  return { instanceKey, type, payload, leaves, at: startedAt + seconds * 1000 + ((seconds * 137) % 900) };
}

export const blockedEvents: LogEntry[] = [
  sent(0, 'checkout#1', 'PAY', shownDuringError),
  sent(4, 'checkout#1', 'RETRY', shownDuringError),
  sent(5, 'checkout#1', 'RETRY', shownDuringError),
  sent(5.6, 'checkout#1', 'RETRY', shownDuringError),
  sent(12, 'checkout#1', 'UPDATE_CARD', shownDuringError, { field: 'number', value: '4242 4242 4242 4242' }),
  sent(19, 'toast#2', 'DISMISS', ['leaving'], { id: 'toast_18' }),
  sent(27, 'checkout#1', 'SET_QTY', shownDuringError, { id: 'sku_1', qty: 3 }),
];

export const errorPreview: Preview = {
  requested: ['payment.error'],
  filled: ['cart.filled', 'shipping.standard'],
  source: 'fixture',
};

const base: Scene = {
  pathname: '/checkout',
  shortcut: '⌥S',
  apple: true,
  machines: [checkout, onboarding],
  previews: {},
  log: [],
};

/** Two machines and no preview. */
export const quietScene: Scene = base;

export const emptyScene: Scene = { ...base, pathname: '/', machines: [] };

/** One preview on the checkout machine, and no blocked event yet. */
export const previewScene: Scene = { ...base, previews: { 'checkout#1': errorPreview } };

/** Every kind of machine, two previews and a full event log. */
export const busyScene: Scene = {
  ...base,
  machines: [checkout, onboarding, toast, cardForm, search, billing, checkoutReducer],
  previews: { 'checkout#1': errorPreview, 'toast#2': { requested: ['leaving'], filled: [], source: 'fixture' } },
  log: blockedEvents,
};

const manyToasts: Machine = {
  ...toast,
  instances: Array.from({ length: 12 }, (_, index) => instance('toast', index + 1, ['visible'], toastOf('visible', `toast_${index + 1}`, 'Saved'))),
};

/** Twelve previews, for the widest count that the launcher shows. */
export const crowdedScene: Scene = {
  ...base,
  machines: [checkout, manyToasts],
  previews: Object.fromEntries(
    manyToasts.instances.map((entry): [string, Preview] => [entry.key, { requested: ['leaving'], filled: [], source: 'fixture' }]),
  ),
};

export function withPreview(scene: Scene, instanceKey: string, preview: Preview): Scene {
  return { ...scene, previews: { ...scene.previews, [instanceKey]: preview } };
}

export function withMachines(scene: Scene, machines: Machine[]): Scene {
  return { ...scene, machines };
}

/** The reducer machine in a state that its definition does not declare. */
export const undeclaredReducer: Machine = {
  ...checkoutReducer,
  instances: [instance('checkout-reducer', 1, [], { step: 'refunded', order: { items, shipping: 'standard' } })],
};
