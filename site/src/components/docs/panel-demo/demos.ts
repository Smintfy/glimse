// The table of panel demos. Pure data, so the Markdown copy of the page can read it on the server.
// A new demo is a new entry here and nothing else.

import type { Adapter } from '@/content/adapters';
import { app, type CaptionedBeat, type Demo, panel, type Step } from './script';

/** The machine ids of the checkout and onboarding demos. The scene uses them too, so a wrong id fails the demo. */
export const machineIds = {
  checkout: { reducer: 'checkout-reducer', xstate: 'checkout-xstate' },
  onboarding: { reducer: 'onboarding-reducer', xstate: 'onboarding-xstate' },
} satisfies Record<string, Record<Adapter, string>>;

/** The machine ids of the dashboard, which is the same for each adapter. */
export const dashboardIds = {
  revenue: 'revenue-chart',
  orders: 'orders-table',
  activity: 'activity-feed',
  invite: 'invite-dialog',
} as const;

/** The machine id of the rows of the uploads list, which is the same for each adapter. */
export const uploadId = 'upload';

/** The checkout leaves that the demos use, by their reducer name. */
const leaves = {
  reducer: { cart: 'cart', processing: 'processing', error: 'error', success: 'success' },
  xstate: { cart: 'payment.idle', processing: 'payment.processing', error: 'payment.error', success: 'payment.success' },
} satisfies Record<Adapter, Record<string, string>>;

type Leaf = keyof (typeof leaves)['reducer'];

/** The scale at which the stage draws the overlay. */
export const PANEL_SCALE = 0.8;

/** The space between the panel and the far edge of the stage, so the panel does not fill the stage. */
const ROOM = 80;

/** The height of a stage that shows a machine page: the margins, the toolbar, the gap, the panel and the room, at the scale of the panel. */
const MACHINE_PAGE_HEIGHT = (16 + 40 + 8 + 380 + 16 + ROOM) * PANEL_SCALE;

/**
 * The height of the dashboard stage.
 * The header and the stat tiles of the dashboard stay above the panel of a machine page.
 */
const DASHBOARD_HEIGHT = 490;

/**
 * The clicks that collapse the compound states of the XState checkout that the States demo does not use.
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

const corner = panel('button[data-tool="corner"]');
const tool = (name: 'pick' | 'machines' | 'settings') => panel(`button[data-tool="${name}"]`);
const tab = (name: 'states' | 'context' | 'events') => panel(`[role="tab"][data-tab="${name}"]`);
const pickLayer = panel('[data-part="pick-layer"]');
const checkout = app('[data-demo="checkout"]');

const tour = (adapter: Adapter): Demo => {
  const { leaf, row } = on(adapter);

  return {
    title: 'Open the panel and preview a state',
    height: MACHINE_PAGE_HEIGHT,
    start: 'tile',
    beats: [
      { caption: 'Click the tile to open the toolbar and the panel.', steps: [{ do: 'click', on: corner }] },
      { caption: 'Select a machine to see its states.', steps: [{ do: 'click', on: row('checkout') }] },
      {
        caption: 'Select a leaf to preview it. The app shows that state.',
        steps: [{ do: 'click', on: leaf('error') }],
        hold: 2400,
      },
      { caption: 'Select the leaf again to release the preview.', steps: [{ do: 'click', on: leaf('error') }] },
      { caption: 'Click Close to close the toolbar and show the tile again.', steps: [{ do: 'click', on: corner }] },
    ],
  };
};

const tile = (): Demo => ({
  title: 'Move and open the tile',
  height: MACHINE_PAGE_HEIGHT,
  place: 'behind',
  start: 'tile',
  beats: [
    {
      caption: 'Drag the tile to a different place. The tile goes to the nearest corner or center of an edge.',
      steps: [{ do: 'drag', from: panel('[data-part="toolbar"]'), to: { x: 0.12, y: 0.12 } }],
    },
    { caption: 'Click the tile. The panel opens beside the toolbar.', steps: [{ do: 'click', on: corner }] },
    {
      caption: 'Hold the pointer on a tool to see its name.',
      steps: [
        { do: 'move', to: tool('pick') },
        { do: 'wait', ms: 1100 },
        { do: 'move', to: tool('machines') },
        { do: 'wait', ms: 900 },
        { do: 'move', to: tool('settings') },
      ],
    },
    { caption: 'Click Close to show the tile again.', steps: [{ do: 'click', on: corner }] },
  ],
});

const pick = (): Demo => ({
  title: 'Pick a machine in the app',
  height: MACHINE_PAGE_HEIGHT,
  place: 'right',
  start: 'machines',
  beats: [
    { caption: 'Click Pick a machine. The panel goes away.', steps: [{ do: 'click', on: tool('pick') }] },
    {
      caption: 'Move the pointer over the app. A blue frame shows the component that owns a machine.',
      steps: [{ do: 'point', at: checkout, through: pickLayer }],
    },
    {
      caption: 'Click the framed component. The page of its machine opens beside it, and the pick goes on.',
      steps: [{ do: 'pick', at: checkout, through: pickLayer }],
    },
    {
      caption: 'Click Pick a machine again. The pick stops, and the panel stays beside the component.',
      steps: [{ do: 'click', on: tool('pick') }],
    },
  ],
});

const machines = (adapter: Adapter): Demo => {
  const { leaf, row } = on(adapter);

  return {
    title: 'Find a machine in the list',
    height: MACHINE_PAGE_HEIGHT,
    start: 'machines',
    scene: 'checkout+onboarding',
    beats: [
      {
        caption: 'Each row is a machine of the page. Select a row to open the page of its machine.',
        steps: [{ do: 'click', on: row('checkout') }],
      },
      {
        caption: 'Preview a leaf. Then click Back to go to the list again.',
        steps: [{ do: 'click', on: leaf('error') }, { do: 'wait', ms: 900 }, { do: 'click', on: panel('button[aria-label="Back"]') }],
      },
      {
        caption: 'A blue dot shows on a machine with a preview. Release all releases every preview.',
        steps: [{ do: 'move', to: row('checkout') }, { do: 'wait', ms: 1000 }, { do: 'click', on: panel('button[data-row="release"]') }],
      },
    ],
  };
};

const states = (adapter: Adapter): Demo => {
  const { leaf, mark } = on(adapter);

  const greyed: CaptionedBeat[] =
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

const context = (adapter: Adapter): Demo => {
  const { leaf } = on(adapter);

  // For a reducer machine, Live is available only for the state that the machine is in, so the menu does not show.
  const menu: CaptionedBeat[] =
    adapter === 'xstate'
      ? [
          {
            caption: 'When the preview can use more than one source, select a different source in the menu.',
            steps: [{ do: 'choose', on: panel('select[aria-label="Context source"]'), option: { value: 'live' } }],
          },
        ]
      : [];

  return {
    title: 'Read the context of a preview',
    height: MACHINE_PAGE_HEIGHT,
    start: { machine: 'checkout' },
    beats: [
      {
        caption: 'Preview a leaf. Then open Context.',
        steps: [{ do: 'click', on: leaf('error') }, { do: 'wait', ms: 700 }, { do: 'click', on: tab('context') }],
      },
      { caption: 'Context shows the context of the preview and the name of its source.', steps: [{ do: 'wait', ms: 600 }] },
      ...menu,
      {
        caption: 'Go back to States. Select the leaf again to release the preview.',
        steps: [{ do: 'click', on: tab('states') }, { do: 'wait', ms: 500 }, { do: 'click', on: leaf('error') }],
      },
    ],
  };
};

const events = (adapter: Adapter): Demo => {
  const { leaf } = on(adapter);
  const retry = app('[data-demo="primary"]');

  return {
    title: 'See the blocked events',
    height: MACHINE_PAGE_HEIGHT,
    start: { machine: 'checkout' },
    beats: [
      { caption: 'Preview a leaf.', steps: [{ do: 'click', on: leaf('error') }] },
      {
        caption: 'Use the app. The preview blocks each event that the app sends.',
        steps: [{ do: 'click', on: retry }, { do: 'wait', ms: 400 }, { do: 'click', on: retry }],
      },
      { caption: 'Events lists the blocked events.', steps: [{ do: 'click', on: tab('events') }] },
      {
        caption: 'Select an event to see its details.',
        steps: [{ do: 'click', on: panel('li[data-part="log-entry"] > details > summary') }],
        hold: 2400,
      },
      {
        caption: 'Clear all removes the events from the list.',
        steps: [{ do: 'click', on: panel('[role="tabpanel"][data-tab="events"] footer button') }],
      },
    ],
  };
};

const dashboard = (): Demo => {
  const row = (machine: keyof typeof dashboardIds) => panel(`button[data-row="machine"][data-machine="${dashboardIds[machine]}"]`);
  const leaf = (name: string) => panel(`li[role="treeitem"][data-leaf="${name}"]`);
  const back = panel('button[aria-label="Back"]');

  return {
    title: 'Preview the states of a dashboard',
    height: DASHBOARD_HEIGHT,
    start: 'machines',
    scene: 'dashboard',
    captions: false,
    beats: [
      {
        steps: [{ do: 'click', on: row('revenue') }, { do: 'click', on: leaf('loading') }, { do: 'wait', ms: 1000 }, { do: 'click', on: leaf('error') }],
        hold: 1600,
      },
      {
        // The panel covers the activity feed, so the toolbar goes to the other side before the preview.
        steps: [
          { do: 'click', on: back },
          { do: 'wait', ms: 500 },
          { do: 'drag', from: panel('[data-part="toolbar"]'), to: { x: 0.12, y: 0.9 } },
          { do: 'wait', ms: 600 },
          { do: 'click', on: row('activity') },
          { do: 'click', on: leaf('empty') },
        ],
        hold: 1600,
      },
      {
        steps: [
          { do: 'click', on: tool('pick') },
          { do: 'point', at: app('[data-demo="orders"]'), through: pickLayer },
          { do: 'wait', ms: 900 },
          { do: 'pick', at: app('[data-demo="invite"]'), through: pickLayer },
          { do: 'click', on: leaf('open') },
          { do: 'wait', ms: 1100 },
          { do: 'click', on: leaf('failed') },
        ],
        hold: 1600,
      },
      {
        steps: [
          { do: 'click', on: tool('pick') },
          { do: 'click', on: back },
          { do: 'wait', ms: 700 },
          { do: 'click', on: panel('button[data-row="release"]') },
        ],
        hold: 1800,
      },
    ],
  };
};

const instances = (): Demo => {
  const row = panel(`button[data-row="machine"][data-machine="${uploadId}"]`);
  const leaf = panel('li[role="treeitem"][data-leaf="failed"]');

  return {
    title: 'Find the instances of a machine',
    height: MACHINE_PAGE_HEIGHT,
    start: 'machines',
    scene: 'uploads',
    beats: [
      {
        caption: 'Each row of the app runs the upload machine. The list shows one machine with three instances.',
        steps: [
          { do: 'move', to: row },
          { do: 'wait', ms: 900 },
          { do: 'click', on: row },
        ],
      },
      {
        caption: 'The picker after the id shows the instance of the page. Select instance 2.',
        // The option values are instance keys that the registry makes at mount, so the step selects by position.
        steps: [{ do: 'choose', on: panel('select[aria-label="Instance"]'), option: { index: 1 } }],
      },
      {
        caption: 'Preview a leaf. Only the second row of the app shows the state.',
        steps: [{ do: 'click', on: leaf }],
        hold: 2400,
      },
      { caption: 'Select the leaf again to release the preview.', steps: [{ do: 'click', on: leaf }] },
    ],
  };
};

export const demos = { tour, tile, pick, machines, states, context, events, dashboard, instances } satisfies Record<
  string,
  (adapter: Adapter) => Demo
>;

export type DemoId = keyof typeof demos;

export function isDemoId(value: string): value is DemoId {
  return Object.hasOwn(demos, value);
}
