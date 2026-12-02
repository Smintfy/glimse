// The table of panel demos. Pure data, so the Markdown copy of the page can read it on the server.
// A new demo is a new entry here and nothing else.

import type { Adapter } from '@/content/adapters';
import { type Beat, type Demo, panel, type Step } from './script';

/** The machine ids of the checkout and onboarding demos. The scene uses them too, so a wrong id fails the demo. */
export const machineIds = {
  checkout: { reducer: 'checkout-reducer', xstate: 'checkout-xstate' },
  onboarding: { reducer: 'onboarding-reducer', xstate: 'onboarding-xstate' },
} satisfies Record<string, Record<Adapter, string>>;

/** The checkout leaves that the demos use, by their reducer name. */
const leaves = {
  reducer: { cart: 'cart', processing: 'processing', error: 'error', success: 'success' },
  xstate: { cart: 'payment.idle', processing: 'payment.processing', error: 'payment.error', success: 'payment.success' },
} satisfies Record<Adapter, Record<string, string>>;

type Leaf = keyof (typeof leaves)['reducer'];

/** The height of a stage that shows a machine page: the margins, the toolbar, the gap and the panel. */
const MACHINE_PAGE_HEIGHT = 16 + 40 + 8 + 380 + 16;

/**
 * The clicks that collapse the compound states of the XState checkout that the demos do not use.
 * The payment leaves then fit in the panel with no scroll.
 */
function collapse(adapter: Adapter): Step[] {
  if (adapter === 'reducer') return [];

  return ['cart', 'shipping', 'editing'].map((key) => ({
    do: 'click',
    on: { in: 'panel', selector: '[role="treeitem"][aria-expanded="true"] > [data-part="node"]', text: key },
  }));
}

function on(adapter: Adapter) {
  return {
    leaf: (name: Leaf) => panel(`li[role="treeitem"][data-leaf="${leaves[adapter][name]}"]`),
    mark: (name: Leaf, kind: 'recorded' | 'fixture') =>
      panel(`[data-leaf="${leaves[adapter][name]}"] .mark[data-kind="${kind}"]`),
    row: (machine: keyof typeof machineIds) =>
      panel(`button[data-row="machine"][data-machine="${machineIds[machine][adapter]}"]`),
  };
}

const states = (adapter: Adapter): Demo => {
  const { leaf, mark } = on(adapter);

  const greyed: Beat[] =
    adapter === 'reducer'
      ? [
          {
            caption: 'A greyed state has no recording and no fixture, so you cannot preview it.',
            steps: [{ do: 'move', to: leaf('success') }],
          },
        ]
      : [];

  return {
    title: 'Preview a state',
    height: MACHINE_PAGE_HEIGHT,
    start: { machine: 'checkout' },
    setup: collapse(adapter),
    beats: [
      {
        caption: 'Select a leaf to preview it. The app shows that state.',
        steps: [{ do: 'click', on: leaf('processing') }, { do: 'wait', ms: 1000 }, { do: 'click', on: leaf('error') }],
      },
      {
        caption: 'The ring is the state that the machine is in. The blue dot is the preview.',
        steps: [{ do: 'move', to: leaf('cart') }],
      },
      {
        caption: 'R is a recording and F is a fixture. A preview uses one of them as its context.',
        steps: [{ do: 'move', to: mark('cart', 'recorded') }, { do: 'wait', ms: 600 }, { do: 'move', to: mark('cart', 'fixture') }],
      },
      ...greyed,
      { caption: 'Select the leaf again to release the preview.', steps: [{ do: 'click', on: leaf('error') }] },
    ],
  };
};

export const demos = { states } satisfies Record<string, (adapter: Adapter) => Demo>;

export type DemoId = keyof typeof demos;

export function isDemoId(value: string): value is DemoId {
  return Object.hasOwn(demos, value);
}
