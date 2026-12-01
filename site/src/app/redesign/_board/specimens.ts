// Every state and part of the panel, as data. Each candidate renders the same list.

import {
  blockedEvents,
  busyScene,
  cardForm,
  checkout,
  checkoutReducer,
  crowdedScene,
  emptyScene,
  onboarding,
  previewScene,
  quietScene,
  search,
  stateless,
  toast,
  undeclaredReducer,
  withMachines,
  withPreview,
} from '@/app/redesign/_board/data';
import type { Page, Scene, View } from '@/app/redesign/_board/scene';

export type GroupId = 'launcher' | 'list' | 'states' | 'context' | 'events' | 'settings';

export interface SpecimenGroup {
  id: GroupId;
  title: string;
  /** The short title, for the links at the top of a candidate page. */
  nav: string;
  blurb: string;
  /** The launcher specimens are small, so more of them fit in a row. */
  size: 'small' | 'panel';
}

export const groups: readonly SpecimenGroup[] = [
  {
    id: 'launcher',
    title: 'Launcher',
    nav: 'Launcher',
    blurb: 'What stays on the page while the panel is closed. It shows that previews are on.',
    size: 'small',
  },
  {
    id: 'list',
    title: 'Machine list',
    nav: 'Machine list',
    blurb: 'The first page. It lists each machine on the page, with its instances and its previews.',
    size: 'panel',
  },
  {
    id: 'states',
    title: 'Machine page: states',
    nav: 'States',
    blurb: 'The state tree of one instance. A click on a leaf previews it, and a second click releases it.',
    size: 'panel',
  },
  {
    id: 'context',
    title: 'Machine page: context',
    nav: 'Context',
    blurb: 'The context that the app shows, the source of a preview, and the copy actions.',
    size: 'panel',
  },
  {
    id: 'events',
    title: 'Machine page: blocked events',
    nav: 'Events',
    blurb: 'The events that the UI sent during a preview. The machine did not get them.',
    size: 'panel',
  },
  {
    id: 'settings',
    title: 'Settings',
    nav: 'Settings',
    blurb: 'The keyboard shortcuts.',
    size: 'panel',
  },
];

export interface Specimen {
  id: string;
  group: GroupId;
  title: string;
  note: string;
  scene: Scene;
  view: View;
}

const closed: View = { open: false, page: { kind: 'machines' }, corner: 'bottom-right', collapsed: [], openEntries: [] };
const list: View = { ...closed, open: true };

function machinePage(machineId: string, ordinal = 1): Page {
  return { kind: 'machine', machineId, instanceKey: `${machineId}#${ordinal}` };
}

const checkoutPage: View = { ...list, page: machinePage('checkout') };

/** The cart and shipping regions are collapsed, so that the context and the events are near the tree. */
const compactCheckout: View = { ...checkoutPage, collapsed: ['cart', 'shipping'] };

const settingsPage: View = { ...list, page: { kind: 'settings' } };

const everyMachine = busyScene;
const quietEveryMachine: Scene = { ...everyMachine, previews: {}, log: [] };

export const specimens: readonly Specimen[] = [
  {
    id: 'launcher-rest',
    group: 'launcher',
    title: 'At rest',
    note: 'No preview is on.',
    scene: quietScene,
    view: closed,
  },
  {
    id: 'launcher-hover',
    group: 'launcher',
    title: 'Hover',
    note: 'The pointer is on the launcher.',
    scene: quietScene,
    view: { ...closed, force: { state: 'hover', target: 'launcher' } },
  },
  {
    id: 'launcher-press',
    group: 'launcher',
    title: 'Pressed',
    note: 'Also the look during a drag to a different corner.',
    scene: quietScene,
    view: { ...closed, force: { state: 'active', target: 'launcher' } },
  },
  {
    id: 'launcher-focus',
    group: 'launcher',
    title: 'Keyboard focus',
    note: 'After the panel closes, focus goes back to the launcher.',
    scene: quietScene,
    view: { ...closed, force: { state: 'focus', target: 'launcher' } },
  },
  {
    id: 'launcher-tooltip',
    group: 'launcher',
    title: 'Tooltip',
    note: 'The name and the toggle shortcut.',
    scene: quietScene,
    view: { ...closed, force: { state: 'hover', target: 'launcher' }, tooltip: 'launcher' },
  },
  {
    id: 'launcher-preview',
    group: 'launcher',
    title: 'One preview',
    note: 'The app shows a state that the machine is not in.',
    scene: previewScene,
    view: closed,
  },
  {
    id: 'launcher-many',
    group: 'launcher',
    title: 'Twelve previews',
    note: 'The widest count.',
    scene: crowdedScene,
    view: closed,
  },
  {
    id: 'list-empty',
    group: 'list',
    title: 'No machines',
    note: 'No hook has registered a machine yet.',
    scene: emptyScene,
    view: list,
  },
  {
    id: 'list-two',
    group: 'list',
    title: 'Two machines',
    note: 'The usual case, with no preview.',
    scene: quietScene,
    view: list,
  },
  {
    id: 'list-full',
    group: 'list',
    title: 'Every kind of row',
    note: 'A child machine, three instances, a long name, two previews, and Release all.',
    scene: everyMachine,
    view: list,
  },
  {
    id: 'list-hover',
    group: 'list',
    title: 'Row hover',
    note: 'The pointer is on onboarding.',
    scene: quietEveryMachine,
    view: { ...list, force: { state: 'hover', target: 'machine:onboarding' } },
  },
  {
    id: 'list-focus',
    group: 'list',
    title: 'Row focus',
    note: 'The arrow keys move the focus. Enter opens the machine.',
    scene: quietEveryMachine,
    view: { ...list, force: { state: 'focus', target: 'machine:toast' } },
  },
  {
    id: 'list-long-path',
    group: 'list',
    title: 'Long page path',
    note: 'The path of the page is longer than the panel.',
    scene: { ...quietScene, pathname: '/dashboard/projects/prj_8fK2mQ/settings/billing/invoices' },
    view: list,
  },
  {
    id: 'states-live',
    group: 'states',
    title: 'Live',
    note: 'No preview. The machine has three regions, so three leaves are live.',
    scene: quietScene,
    view: checkoutPage,
  },
  {
    id: 'states-preview',
    group: 'states',
    title: 'Preview of one state',
    note: 'payment.error is previewed. The other regions keep their live leaves.',
    scene: previewScene,
    view: checkoutPage,
  },
  {
    id: 'states-parallel',
    group: 'states',
    title: 'Preview of two states',
    note: 'Two regions are previewed. The third region is filled with its live leaf.',
    scene: withPreview(quietScene, 'checkout#1', {
      requested: ['payment.processing', 'cart.empty'],
      filled: ['shipping.standard'],
      source: 'fixture',
    }),
    view: checkoutPage,
  },
  {
    id: 'states-collapsed',
    group: 'states',
    title: 'Collapsed groups',
    note: 'shipping and payment.editing are collapsed.',
    scene: quietScene,
    view: { ...checkoutPage, collapsed: ['shipping', 'payment.editing'] },
  },
  {
    id: 'states-hover',
    group: 'states',
    title: 'Leaf hover',
    note: 'The pointer is on shipping.express.',
    scene: quietScene,
    view: { ...checkoutPage, force: { state: 'hover', target: 'leaf:shipping.express' } },
  },
  {
    id: 'states-focus',
    group: 'states',
    title: 'Leaf focus',
    note: 'The arrow keys move the focus. Enter previews the leaf.',
    scene: quietScene,
    view: { ...checkoutPage, force: { state: 'focus', target: 'leaf:payment.processing' } },
  },
  {
    id: 'states-instances',
    group: 'states',
    title: 'Instance picker',
    note: 'toast has three instances. The second one is previewed.',
    scene: everyMachine,
    view: { ...list, page: machinePage('toast', 2) },
  },
  {
    id: 'states-label',
    group: 'states',
    title: 'Instance label',
    note: 'One instance, which the app labelled with debug.label.',
    scene: quietEveryMachine,
    view: { ...list, page: machinePage('search') },
  },
  {
    id: 'states-children',
    group: 'states',
    title: 'Parent of a child machine',
    note: 'checkout has a child actor. The page links to it.',
    scene: quietEveryMachine,
    view: { ...compactCheckout, collapsed: ['cart', 'shipping', 'payment'] },
  },
  {
    id: 'states-child',
    group: 'states',
    title: 'Child machine',
    note: 'A child machine is read-only. The page names its parent.',
    scene: quietEveryMachine,
    view: { ...list, page: machinePage('card-form') },
  },
  {
    id: 'states-no-data',
    group: 'states',
    title: 'State with no data',
    note: 'A reducer machine. success has no recording and no fixture, so it cannot be previewed. The pointer is on it.',
    scene: withMachines(quietScene, [checkout, checkoutReducer]),
    view: { ...list, page: machinePage('checkout-reducer'), force: { state: 'hover', target: 'leaf:success' }, tooltip: 'leaf:success' },
  },
  {
    id: 'states-undeclared',
    group: 'states',
    title: 'Undeclared state',
    note: 'The reducer machine is in a state that its definition does not declare.',
    scene: withMachines(quietScene, [checkout, undeclaredReducer]),
    view: { ...list, page: machinePage('checkout-reducer') },
  },
  {
    id: 'states-none',
    group: 'states',
    title: 'No states',
    note: 'The machine has no states to list.',
    scene: withMachines(quietScene, [checkout, stateless]),
    view: { ...list, page: machinePage('analytics') },
  },
  {
    id: 'context-live',
    group: 'context',
    title: 'Live context',
    note: 'No preview, so the context has no source to select.',
    scene: withMachines(quietScene, [onboarding, checkout]),
    view: { ...list, page: machinePage('onboarding'), tab: 'context' },
  },
  {
    id: 'context-sources',
    group: 'context',
    title: 'Source of a preview',
    note: 'payment.error has a recording and a fixture. Recorded is selected.',
    scene: withPreview(quietScene, 'checkout#1', { requested: ['payment.error'], filled: ['cart.filled', 'shipping.standard'], source: 'recorded' }),
    view: { ...compactCheckout, tab: 'context' },
  },
  {
    id: 'context-disabled-source',
    group: 'context',
    title: 'Source with no data',
    note: 'payment.processing has no recording. The tooltip says why Recorded is off.',
    scene: withPreview(quietScene, 'checkout#1', { requested: ['payment.processing'], filled: ['cart.filled', 'shipping.standard'], source: 'fixture' }),
    view: { ...compactCheckout, tab: 'context', force: { state: 'hover', target: 'source:recorded' }, tooltip: 'source:recorded' },
  },
  {
    id: 'context-fallback',
    group: 'context',
    title: 'Fallback to live context',
    note: 'invite has no recording and no fixture, so the preview uses the live context.',
    scene: withPreview(withMachines(quietScene, [onboarding, checkout]), 'onboarding#1', { requested: ['invite'], filled: [], source: 'live' }),
    view: { ...list, page: machinePage('onboarding'), tab: 'context' },
  },
  {
    id: 'context-types',
    group: 'context',
    title: 'Every kind of value',
    note: 'Strings, numbers, literals, values that JSON cannot hold, empty and nested branches.',
    scene: withMachines(quietScene, [search, checkout]),
    view: { ...list, page: machinePage('search'), tab: 'context' },
  },
  {
    id: 'context-copied',
    group: 'context',
    title: 'Copied',
    note: 'Copy context was pressed. The status shows for two seconds.',
    scene: previewScene,
    view: { ...compactCheckout, tab: 'context', copied: { action: 'context', ok: true } },
  },
  {
    id: 'context-copy-failed',
    group: 'context',
    title: 'Copy failed',
    note: 'The browser refused the clipboard for Copy JSON.',
    scene: previewScene,
    view: { ...compactCheckout, tab: 'context', copied: { action: 'json', ok: false } },
  },
  {
    id: 'events-empty',
    group: 'events',
    title: 'No events',
    note: 'A preview is on, and the UI has sent no event yet.',
    scene: previewScene,
    view: { ...compactCheckout, tab: 'events' },
  },
  {
    id: 'events-list',
    group: 'events',
    title: 'Events',
    note: 'A run of three, a payload, and an event from a different instance.',
    scene: { ...everyMachine, machines: [checkout, onboarding, toast] },
    view: { ...compactCheckout, tab: 'events' },
  },
  {
    id: 'events-open',
    group: 'events',
    title: 'Open event',
    note: 'The run of three and the event with a payload are open.',
    scene: { ...everyMachine, machines: [checkout, onboarding, toast] },
    view: { ...compactCheckout, tab: 'events', openEntries: [2, 3] },
  },
  {
    id: 'settings-apple',
    group: 'settings',
    title: 'Shortcuts on macOS',
    note: 'The toggle shortcut is on.',
    scene: quietScene,
    view: settingsPage,
  },
  {
    id: 'settings-other',
    group: 'settings',
    title: 'Shortcuts on other systems',
    note: 'The app turned the toggle shortcut off.',
    scene: { ...quietScene, apple: false, shortcut: undefined },
    view: settingsPage,
  },
];

/** The scene of the overview page and of the live demo. */
export const heroScene: Scene = { ...previewScene, machines: [checkout, onboarding, toast, cardForm], log: blockedEvents.slice(0, 5) };

export const heroView: View = checkoutPage;
