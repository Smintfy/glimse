import { fireEvent, render } from '@testing-library/react';
import { figureReducer, KotickFigure, type FigurePage, type KotickFigureProps } from 'kotick/figure';
import { defineFixtures as defineReducerFixtures, defineReducerMachine } from 'kotick/reducer';
import { defineFixtures, useMachine } from 'kotick/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createMachine } from 'xstate';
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
async function renderFigure(props: Omit<KotickFigureProps, 'position' | 'portalTarget'>) {
  const frame = document.createElement('div');
  document.body.append(frame);
  onTestFinished(() => frame.remove());
  render(<KotickFigure {...props} position="top-left" portalTarget={frame} />);
  await flush();
  const root = frame.querySelector('[data-kotick-root]')?.shadowRoot;

  if (!root) throw new Error('The figure rendered no overlay.');

  return root;
}

/** What the open panel shows, read from the header, the machine rows, the selected tab, the leaves, the source, the context and Release all. */
function shown(root: ShadowRoot) {
  const panel = root.querySelector<HTMLElement>('section[aria-label="Kotick"]');

  if (!panel) throw new Error('The panel is closed.');
  const text = (element: Element | null) => element?.textContent ?? '';

  return {
    page: panel.dataset.page,
    title: text(panel.querySelector('h2')),
    header: [...panel.querySelectorAll('header [data-part="count"], header [data-part="path"]')].map(text),
    rows: [...panel.querySelectorAll('[data-row="machine"] [data-part="row-name"]')].map(text),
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
    context: [...panel.querySelectorAll('[data-part="json-row"]')].map(text),
    release: text(panel.querySelector('[data-row="release"] [data-part="count"]')),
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
] satisfies { name: string; page: FigurePage; expected: ReturnType<typeof shown> }[])('opens the panel on the $name', async ({ page, expected }) => {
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
    localStorage.setItem('kotick:ui', stored);

    function App() {
      const [snapshot] = useMachine(pageMachine);

      return <p>{String(snapshot.value)}</p>;
    }

    render(<App />);
    const root = await renderFigure({ page: { kind: 'machines' }, machines: [figureMachine] });
    const rows = shown(root).rows;
    const row = root.querySelector(`[data-machine="${figureMachine.id}"]`);

    if (!row) throw new Error('The figure has no row for its machine.');
    fireEvent.click(row);
    await flush();
    window.dispatchEvent(new Event('pagehide'));

    expect({
      rows,
      title: shown(root).title,
      settings: localStorage.getItem('kotick:ui'),
      recordings: Object.keys(sessionStorage).filter((key) => key.startsWith('kotick:recorded:')),
    }).toEqual({
      rows: [figureMachine.id],
      title: figureMachine.id,
      settings: stored,
      recordings: [`kotick:recorded:${pageMachine.id}`],
    });
  });
});
