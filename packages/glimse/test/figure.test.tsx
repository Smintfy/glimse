import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Glimse } from 'glimse';
import { figureReducer, GlimseFigure } from 'glimse/figure';
import type { FigurePage, GlimseFigureProps } from 'glimse/figure';
import { defineFixtures as defineReducerFixtures, defineReducerMachine, useMachineReducer } from 'glimse/reducer';
import { defineFixtures, useMachine } from 'glimse/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createMachine } from 'xstate';
import { stateText } from './support/app';
import { flush, freshId } from './support/panel';

function createCheckoutMachine(id: string) {
  return createMachine({
    id,
    type: 'parallel',
    context: { error: '' },
    states: {
      card: { initial: 'idle', states: { idle: {}, error: {} } },
      shipping: { initial: 'standard', states: { standard: {}, express: {} } },
    },
  });
}

function createToggleMachine(id: string) {
  return createMachine({ id, initial: 'off', states: { off: {}, on: {} } });
}

type Light = { color: 'red' } | { color: 'green' } | { color: 'broken'; reason: string };

function createLightMachine(id: string) {
  return defineReducerMachine<Light, { type: 'NEXT' }>()({ id, discriminant: 'color', states: { red: {}, green: {}, broken: {} } });
}

/** Renders the figure into a frame of its own, and returns the shadow root of its overlay. */
async function renderFigure(props: Omit<GlimseFigureProps, 'position' | 'portalTarget'>) {
  const frame = document.createElement('div');
  document.body.append(frame);
  onTestFinished(() => frame.remove());
  render(<GlimseFigure {...props} position="top-left" portalTarget={frame} />);
  await flush();
  const root = frame.querySelector('[data-glimse-root]')?.shadowRoot;

  if (!root) {
    throw new Error('The figure rendered no overlay.');
  }

  return root;
}

const textOf = (element: Element | null) => element?.textContent ?? '';

/** What the open panel shows, read from the header, the machine rows, the selected tab, the leaves, the source, the context and Release all. */
function shown(root: ShadowRoot) {
  const panel = root.querySelector<HTMLElement>('section[aria-label="Glimse"]');

  if (!panel) {
    throw new Error('The panel is closed.');
  }

  return {
    page: panel.dataset.page,
    title: textOf(panel.querySelector('h2')),
    header: [...panel.querySelectorAll('header [data-part="count"], header [data-part="path"]')].map(textOf),
    rows: [...panel.querySelectorAll('[data-row="machine"] [data-part="row-name"]')].map(textOf),
    tab: panel.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.dataset.tab ?? 'none',
    leaves: Object.fromEntries(
      [...panel.querySelectorAll<HTMLElement>('[data-leaf]')].map((leaf) => [
        leaf.dataset.leaf,
        [
          ...[...leaf.querySelectorAll<HTMLElement>('[data-kind]')].map((mark) => mark.dataset.kind),
          ...(leaf.getAttribute('aria-selected') === 'true' ? ['previewed'] : []),
        ],
      ]),
    ),
    source: panel.querySelector<HTMLElement>('[data-part="source"]')?.dataset.source ?? 'none',
    context: [...panel.querySelectorAll('[data-part="json-row"]')].map(textOf),
    release: textOf(panel.querySelector('[data-row="release"] [data-part="count"]')),
  };
}

// Each figure has its own registry, so the machines of the table can keep their ids.
test.each([
  {
    name: 'machine list',
    page: { kind: 'machines' },
    expected: {
      page: 'machines',
      title: 'Machines',
      header: ['2 machines', '/'],
      rows: ['checkout-figure', 'toggle-figure'],
      tab: 'none',
      leaves: {},
      source: 'none',
      context: [],
      release: '',
    },
  },
  {
    name: 'page of a machine, with a preview',
    page: { kind: 'machine', machineId: 'checkout-figure', preview: { leaves: ['card.error'], source: 'fixture' } },
    expected: {
      page: 'machine',
      title: 'checkout-figure',
      header: [],
      rows: [],
      tab: 'states',
      leaves: {
        'card.idle': ['recorded'],
        'card.error': ['fixture', 'previewed'],
        'shipping.standard': ['recorded'],
        'shipping.express': ['none'],
      },
      source: 'fixture',
      context: ['error: "Card declined"'],
      release: '1 previewed state',
    },
  },
  {
    name: 'Context tab of a machine',
    page: { kind: 'machine', machineId: 'toggle-figure', tab: 'context' },
    expected: {
      page: 'machine',
      title: 'toggle-figure',
      header: [],
      rows: [],
      tab: 'context',
      leaves: { off: ['recorded'], on: ['none'] },
      source: 'none',
      context: ['{}'],
      release: '',
    },
  },
  {
    name: 'settings page',
    page: { kind: 'settings' },
    expected: {
      page: 'settings',
      title: 'Settings',
      header: [],
      rows: [],
      tab: 'none',
      leaves: {},
      source: 'none',
      context: [],
      release: '',
    },
  },
] satisfies Array<{ name: string; page: FigurePage; expected: ReturnType<typeof shown> }>)('opens the panel on the $name', async ({ page, expected }) => {
  const checkout = createCheckoutMachine('checkout-figure');
  const fixtures = defineFixtures(checkout, { 'card.error': { context: { error: 'Card declined' } } });
  const root = await renderFigure({ page, machines: [checkout, createToggleMachine('toggle-figure')], fixtures: [fixtures] });

  expect(shown(root)).toEqual(expected);
});

describe('with a reducer machine', () => {
  test('lists its states, marks its state recorded, and previews the fixture of another state', async () => {
    const light = createLightMachine('light-figure');
    const fixtures = defineReducerFixtures(light, { broken: { color: 'broken', reason: 'Bulb out' } });

    const root = await renderFigure({
      page: { kind: 'machine', machineId: 'light-figure', preview: { leaves: ['broken'] } },
      reducers: [figureReducer(light, { color: 'red' })],
      fixtures: [fixtures],
    });

    expect(shown(root)).toEqual({
      page: 'machine',
      title: 'light-figure',
      header: [],
      rows: [],
      tab: 'states',
      leaves: { red: ['recorded'], green: ['none'], broken: ['fixture', 'previewed'] },
      source: 'fixture',
      context: ['color: "broken"', 'reason: "Bulb out"'],
      release: '1 previewed state',
    });
  });
});

describe('next to the machines of the page', () => {
  test('shows only its own machines, and reads and writes no storage', async () => {
    const pageMachine = createToggleMachine(freshId('page-toggle'));
    const figureMachine = createToggleMachine(freshId('figure-toggle'));
    const stored = JSON.stringify({ v: 1, open: false, machine: pageMachine.id });
    localStorage.setItem('glimse:ui', stored);

    function App() {
      const [snapshot] = useMachine(pageMachine);

      return <p>{stateText(snapshot.value)}</p>;
    }

    render(<App />);
    const root = await renderFigure({ page: { kind: 'machines' }, machines: [figureMachine] });
    const rows = shown(root).rows;
    const row = root.querySelector(`[data-machine="${figureMachine.id}"]`);

    if (!row) {
      throw new Error('The figure has no row for its machine.');
    }

    fireEvent.click(row);
    await flush();
    window.dispatchEvent(new Event('pagehide'));

    expect({
      rows,
      title: shown(root).title,
      settings: localStorage.getItem('glimse:ui'),
      recordings: Object.keys(sessionStorage).filter((key) => key.startsWith('glimse:recorded:')),
    }).toEqual({
      rows: [figureMachine.id],
      title: figureMachine.id,
      settings: stored,
      recordings: [`glimse:recorded:${pageMachine.id}`],
    });
  });
});

type Pay = { step: 'cart' } | { step: 'declined'; reason: string };

function createPayReducer(id: string) {
  return defineReducerMachine<Pay, { type: 'RETRY' }>()({
    id,
    discriminant: 'step',
    states: { cart: { on: { RETRY: () => ({ step: 'cart' }) } }, declined: { on: { RETRY: () => ({ step: 'cart' }) } } },
  });
}

function createPayMachine(id: string) {
  return createMachine({
    id,
    initial: 'cart',
    context: { reason: '' },
    states: { cart: { on: { RETRY: 'cart' } }, declined: { on: { RETRY: 'cart' } } },
  });
}

/** An app of each adapter that shows its state and sends RETRY, with a fixture of the declined state. */
const adapters = [
  {
    adapter: 'reducer',
    create(id: string) {
      const machine = createPayReducer(id);

      function App(): ReactNode {
        const [state, dispatch] = useMachineReducer(machine, { step: 'cart' });

        return <PayView step={state.step} reason={state.step === 'declined' ? state.reason : ''} retry={() => dispatch({ type: 'RETRY' })} />;
      }

      return { app: <App />, fixtures: defineReducerFixtures(machine, { declined: { step: 'declined', reason: 'Card declined' } }) };
    },
  },
  {
    adapter: 'xstate',
    create(id: string) {
      const machine = createPayMachine(id);

      function App(): ReactNode {
        const [snapshot, send] = useMachine(machine);

        return <PayView step={stateText(snapshot.value)} reason={snapshot.context.reason} retry={() => send({ type: 'RETRY' })} />;
      }

      return { app: <App />, fixtures: defineFixtures(machine, { declined: { context: { reason: 'Card declined' } } }) };
    },
  },
];

function PayView({ step, reason, retry }: { step: string; reason: string; retry: () => void }): ReactNode {
  return (
    <>
      <output aria-label="pay">{reason === '' ? step : `${step}: ${reason}`}</output>
      <button type="button" onClick={retry}>
        Retry
      </button>
    </>
  );
}

async function click(element: Element | null | undefined): Promise<void> {
  if (!element) {
    throw new Error('The overlay has no such control.');
  }

  fireEvent.click(element);
  await flush();
}

describe('with an app as children', () => {
  test.each(adapters)('previews the $adapter app from the figure, and keeps it out of the page registry', async ({ create }) => {
    const id = freshId('pay');
    const { app, fixtures } = create(id);
    const pageFrame = document.createElement('div');
    document.body.append(pageFrame);
    onTestFinished(() => pageFrame.remove());
    render(<Glimse defaultOpen portalTarget={pageFrame} />);
    const root = await renderFigure({ page: { kind: 'machine', machineId: id }, fixtures: [fixtures], children: app });
    const before = screen.getByLabelText('pay').textContent;
    await click(root.querySelector('[data-leaf="declined"]'));
    const previewed = screen.getByLabelText('pay').textContent;
    const pageRoot = pageFrame.querySelector('[data-glimse-root]')?.shadowRoot;
    await click(pageRoot?.querySelector('button[data-tool="machines"]'));

    expect({
      before,
      previewed,
      figureTitle: shown(root).title,
      pageRows: [...(pageRoot?.querySelectorAll('button[data-machine]') ?? [])].map((row) => row.getAttribute('data-machine')),
    }).toEqual({ before: 'cart', previewed: 'declined: Card declined', figureTitle: id, pageRows: [] });
  });

  test.each(adapters)('logs a click in the $adapter app during a preview in the Events tab of the figure', async ({ create }) => {
    const id = freshId('pay');
    const { app, fixtures } = create(id);
    const root = await renderFigure({ page: { kind: 'machine', machineId: id }, fixtures: [fixtures], children: app });
    await click(root.querySelector('[data-leaf="declined"]'));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await flush();
    await click(root.querySelector('[role="tab"][data-tab="events"]'));

    expect({
      app: screen.getByLabelText('pay').textContent,
      tab: root.querySelector('[role="tab"][data-tab="events"]')?.textContent,
      events: [...root.querySelectorAll('[data-part="log-entry"] [data-part="event"]')].map((event) => event.textContent),
    }).toEqual({ app: 'declined: Card declined', tab: 'Events1 blocked', events: ['RETRY'] });
  });
});

describe('on the tile page', () => {
  test('starts closed, and opens the toolbar on a click of the tile', async () => {
    const root = await renderFigure({ page: { kind: 'tile' }, machines: [createToggleMachine('toggle-tile')] });
    const tile = root.querySelector('button[data-tool="corner"]');
    const closed = tile?.getAttribute('aria-expanded');
    await click(tile);

    expect({ closed, open: tile?.getAttribute('aria-expanded') }).toEqual({ closed: 'false', open: 'true' });
  });
});

describe('on the settings page', () => {
  test('shows the pick prop in the Pick opens select', async () => {
    const root = await renderFigure({ page: { kind: 'settings' }, pick: 'toolbar' });
    const select = root.querySelector<HTMLSelectElement>('select[aria-label="Pick opens"]');

    expect(select?.value).toEqual('toolbar');
  });
});
