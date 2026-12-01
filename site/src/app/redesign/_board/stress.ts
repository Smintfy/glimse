// Scenes that try to break a layout: long names with no place to break, deep trees, large numbers, large contexts.
// A candidate that sets `stress` shows them in a section of its page.

import { quietScene } from '@/app/redesign/_board/data';
import {
  special,
  type Instance,
  type Json,
  type JsonObject,
  type LeafData,
  type LogEntry,
  type Machine,
  type Page,
  type Scene,
  type StateNode,
  type View,
} from '@/app/redesign/_board/scene';

export interface StressCase {
  id: string;
  title: string;
  /** What the case tries to break. */
  note: string;
  scene: Scene;
  view: View;
  /** The stage is a window that is 320px wide, and the overlay is in its corner. */
  narrow?: boolean;
}

function leaf(id: string): StateNode {
  return { id, key: id.slice(id.lastIndexOf('.') + 1), type: 'atomic', children: [] };
}

function group(id: string, children: StateNode[]): StateNode {
  return { id, key: id.slice(id.lastIndexOf('.') + 1), type: 'compound', children };
}

function instance(machineId: string, ordinal: number, active: string[], context: Json, label?: string, parentKey?: string): Instance {
  return { key: `${machineId}#${ordinal}`, label: `${label ?? machineId} · ${ordinal}`, labelled: label !== undefined, parentKey, active, context };
}

function machine(id: string, nodes: StateNode[], instances: Instance[], data: Record<string, LeafData> = {}, adapter: Machine['adapter'] = 'xstate'): Machine {
  return { id, adapter, parallel: false, nodes, data, instances };
}

function page(machineId: string, ordinal = 1): Page {
  return { kind: 'machine', machineId, instanceKey: `${machineId}#${ordinal}` };
}

const open: View = { open: true, page: { kind: 'machines' }, corner: 'bottom-right', collapsed: [], openEntries: [] };

// A name with hyphens can break at a hyphen. A name in one word has no place to break.
const HYPHENS = 'subscription-billing-reconciliation-and-invoice-retry-orchestrator-machine-v2';
const ONE_WORD = 'SubscriptionBillingReconciliationAndInvoiceRetryOrchestratorMachineVersionTwo';
const LONG_LABEL = 'Checkout sidebar summary for returning customers with a saved card';
const LONG_PATH = '/app/workspaces/seal-labs-international/projects/checkout-redesign-2026/settings/billing/invoices/2026-11/overdue';
const LONG_URL = `https://cdn.example.com/assets/products/linen-tote/variants/natural/images/${'0123456789abcdef'.repeat(8)}.webp?width=1600&quality=85`;

const twoStates = [leaf('idle'), leaf('busy')];
const small: JsonObject = { ready: true };

// The list: many machines, long names, names in other scripts, a machine with 128 instances.

const crowd = Array.from({ length: 128 }, (_, index) => instance(ONE_WORD, index + 1, ['idle'], small, index === 127 ? LONG_LABEL : undefined));

const listMachines: Machine[] = [
  machine(HYPHENS, twoStates, [instance(HYPHENS, 1, ['idle'], small)]),
  machine(ONE_WORD, twoStates, crowd),
  machine('payment-card-form-with-three-d-secure-challenge-and-fallback', twoStates, [
    instance('payment-card-form-with-three-d-secure-challenge-and-fallback', 1, ['idle'], small, undefined, `${HYPHENS}#1`),
  ]),
  machine('结账流程-购物车-配送-付款', twoStates, [instance('结账流程-购物车-配送-付款', 1, ['idle'], small)]),
  machine('مرحبا-بالعالم-آلة-الحالة', twoStates, [instance('مرحبا-بالعالم-آلة-الحالة', 1, ['idle'], small)]),
  machine('check out 🛒 with spaces and emoji 🧾🧾🧾', twoStates, [instance('check out 🛒 with spaces and emoji 🧾🧾🧾', 1, ['idle'], small)]),
  machine('a', twoStates, [instance('a', 1, ['idle'], small)]),
  ...Array.from({ length: 24 }, (_, index) => {
    const id = `machine-${String(index + 1).padStart(2, '0')}`;

    return machine(id, twoStates, [instance(id, 1, ['idle'], small)]);
  }),
];

const listScene: Scene = {
  ...quietScene,
  pathname: LONG_PATH,
  machines: listMachines,
  previews: Object.fromEntries(
    [`${HYPHENS}#1`, `${ONE_WORD}#128`, ...Array.from({ length: 12 }, (_, index) => `machine-${String(index + 1).padStart(2, '0')}#1`)].map((key) => [
      key,
      { requested: ['busy'], filled: [], source: 'live' as const },
    ]),
  ),
};

// The tree: eight levels, long keys, marks at the end of each row.

const WORDS = ['collectingShippingAddressFromTheCustomer', 'validatingPostalCodeAgainstCarrierCoverage', 'awaitingThreeDSecureChallengeResult', 'retryingWithExponentialBackoff'];

function deep(prefix: string, depth: number): StateNode[] {
  const key = WORDS[depth % WORDS.length];
  const id = prefix === '' ? key : `${prefix}.${key}`;

  if (depth === 7) return [leaf(`${id}Leaf`), leaf(`${prefix}.ok`)];

  return [leaf(`${id}First`), group(id, deep(id, depth + 1)), leaf(`${id}Last`)];
}

const deepNodes = deep('', 0);

function leafIds(nodes: readonly StateNode[]): string[] {
  return nodes.flatMap((node) => (node.children.length === 0 ? [node.id] : leafIds(node.children)));
}

const deepLeaves = leafIds(deepNodes);
const deepest = deepLeaves.find((id) => id.endsWith('Leaf')) ?? deepLeaves[0];

const bigContext: JsonObject = {
  [`${'aVeryLongContextKeyThatGoesOnAndOn'.repeat(2)}`]: 'short',
  imageUrl: LONG_URL,
  description: 'A long line of text with spaces, so it could wrap if the view wrapped its values. '.repeat(4).trim(),
  multiline: 'line one\nline two\n\tline three with a tab',
  unicode: 'emoji 🛒🧾, CJK 结账流程, RTL مرحبا بالعالم, combining é',
  hugeNumber: Number.MAX_SAFE_INTEGER,
  hugeFloat: 1.7976931348623157e308,
  negative: -0.000000123,
  nested: { a: { b: { c: { d: { e: { f: { g: { h: { i: { deepestKey: 'ten levels down' } } } } } } } } } },
  manyItems: Array.from({ length: 150 }, (_, index) => ({ id: `sku_${index}`, qty: index })),
  emptyObject: {},
  emptyArray: [],
  retry: special('ƒ retryWithAVeryLongFunctionNameThatKeepsGoingAndGoing(attempt, options)'),
  missing: special('undefined'),
};

const deepData: Record<string, LeafData> = Object.fromEntries(
  deepLeaves.map((id, index) => [id, index % 3 === 0 ? { recorded: bigContext, fixture: bigContext } : index % 3 === 1 ? { fixture: bigContext } : {}]),
);

const deepMachine = machine(
  ONE_WORD,
  deepNodes,
  crowd.map((other, index) => (index === 127 ? { ...other, active: [deepLeaves[0]], context: bigContext } : { ...other, active: [deepLeaves[0]] })),
  deepData,
);

const deepScene: Scene = {
  ...quietScene,
  pathname: LONG_PATH,
  machines: [deepMachine, ...listMachines.filter((other) => other.id !== ONE_WORD)],
  previews: { [`${ONE_WORD}#128`]: { requested: [deepest], filled: [], source: 'recorded' } },
};

const deepView: View = { ...open, page: page(ONE_WORD, 128) };

// A reducer machine in an undeclared state, with twelve states that have no data. Both warnings show, and the second one is long.

const flat = Array.from({ length: 14 }, (_, index) => leaf(`${WORDS[index % WORDS.length]}Number${index + 1}`));

const reducer = machine(
  'inventory-reservation-reducer',
  flat,
  [instance('inventory-reservation-reducer', 1, [], small)],
  { [flat[0].id]: { fixture: small }, [flat[1].id]: { recorded: small, fixture: small } },
  'reducer',
);

const notesScene: Scene = { ...quietScene, machines: [reducer] };

// A parent with many children, and a child whose parent has a long label.

const parent = machine('order', [group('fulfilment', [leaf('fulfilment.packing'), leaf('fulfilment.shipped')])], [
  instance('order', 1, ['fulfilment.packing'], small, LONG_LABEL),
  instance('order', 2, ['fulfilment.packing'], small, LONG_LABEL),
]);

const childId = 'shipment-tracking-poller-with-carrier-webhooks';

const children = machine(
  childId,
  twoStates,
  Array.from({ length: 14 }, (_, index) => instance(childId, index + 1, ['idle'], small, index % 2 === 0 ? `Parcel ${index + 1} of a split order to a remote address` : undefined, 'order#2')),
  { idle: { recorded: small } },
);

const familyScene: Scene = { ...quietScene, machines: [parent, children] };

// The log: twelve thousand events, long types, long payloads, an event of an instance with a long label.

const startedAt = Date.UTC(2026, 10, 30, 14, 2, 11, 482);

function sent(index: number, instanceKey: string, type: string, payload: JsonObject = {}): LogEntry {
  return { instanceKey, type, payload, leaves: [deepest, deepLeaves[0]], at: startedAt + index * 37 };
}

const log: LogEntry[] = [
  sent(0, `${ONE_WORD}#128`, 'PAY'),
  ...Array.from({ length: 12000 }, (_, index) => sent(index + 1, `${ONE_WORD}#128`, 'POINTER_MOVED_OVER_THE_ORDER_SUMMARY', { x: 1, y: 1 })),
  sent(12001, `${HYPHENS}#1`, 'INVOICE_RETRY_SCHEDULED_AFTER_PAYMENT_PROVIDER_TIMEOUT', { invoiceId: 'in_1PqR8sT2uV3wX4yZ5aB6cD7e', attempt: 17, url: LONG_URL }),
  sent(12002, `${ONE_WORD}#127`, 'X'),
  sent(12003, `${ONE_WORD}#128`, 'UPDATE_SHIPPING_ADDRESS_WITH_A_VERY_LONG_EVENT_TYPE_NAME_THAT_HAS_NO_END', {
    address: { line1: '1 Infinite Loop', line2: 'Building 4, floor 12, desk 1204B', city: 'Cupertino' },
    note: 'Leave the parcel with the neighbor at number 12 if nobody answers the door. '.repeat(3).trim(),
  }),
];

const logScene: Scene = { ...deepScene, log };

export const stressCases: readonly StressCase[] = [
  {
    id: 'stress-list',
    title: 'Machine list',
    note: '31 machines. Names of 77 letters with and without hyphens, names in Chinese and Arabic, a name with emoji, a name of one letter, 128 instances, a long path, 14 previews.',
    scene: listScene,
    view: open,
  },
  {
    id: 'stress-tree',
    title: 'Deep tree',
    note: 'Eight levels of states with keys of about 40 letters. The id of the machine has 77 letters and no hyphen, and its instance is number 128 with a long label.',
    scene: deepScene,
    view: deepView,
  },
  {
    id: 'stress-notes',
    title: 'Two warnings',
    note: 'A reducer machine in an undeclared state. Twelve of its states have no data, and each has a key of about 40 letters.',
    scene: notesScene,
    view: { ...open, page: page('inventory-reservation-reducer') },
  },
  {
    id: 'stress-children',
    title: 'Many children',
    note: 'Fourteen children, each second one with a long label. The states are collapsed, so the list of children is in view.',
    scene: familyScene,
    view: { ...open, page: page('order', 2), collapsed: ['fulfilment'] },
  },
  {
    id: 'stress-child',
    title: 'Child of a long parent',
    note: 'The read-only note names a parent with a label of 66 letters.',
    scene: familyScene,
    view: { ...open, page: page(childId, 1) },
  },
  {
    id: 'stress-context',
    title: 'Large context',
    note: 'A key of 68 letters, a URL of 270 letters, text of four lines, emoji and Arabic, ten levels of objects, an array of 150 items.',
    scene: deepScene,
    view: { ...deepView, tab: 'context' },
  },
  {
    id: 'stress-events',
    title: 'Twelve thousand events',
    note: 'A run of 12,000 equal events, event types of 70 letters, a long payload, and events of instances with long labels.',
    scene: logScene,
    view: { ...deepView, tab: 'events' },
  },
  {
    id: 'stress-event-open',
    title: 'A long event, open',
    note: 'The details of the event with the longest type and payload.',
    scene: logScene,
    view: { ...deepView, tab: 'events', openEntries: [0, 2] },
  },
  {
    id: 'stress-narrow-tree',
    title: 'Deep tree in a narrow window',
    note: 'The window is 320px wide.',
    scene: deepScene,
    view: deepView,
    narrow: true,
  },
  {
    id: 'stress-narrow-events',
    title: 'Events in a narrow window',
    note: 'The window is 320px wide.',
    scene: logScene,
    view: { ...deepView, tab: 'events', openEntries: [0] },
    narrow: true,
  },
];
