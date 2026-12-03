import { fireEvent, render, screen } from '@testing-library/react';
import { useMachine } from 'glimse/xstate';
import { describe, expect, test } from 'vitest';
import { createMachine } from 'xstate';
import { mount, page, press, stateText } from '../support/app';
import { watchConsole } from '../support/console';
import { answer, createBank, createOrderMachine, Order, shownOrder } from '../support/order';
import {
  previewCount,
  clickLeaf,
  copy,
  copyButtons,
  flush,
  freshId,
  overlay,
  panel,
  pickSource,
  preview,
  show,
  sources,
  stateWarnings,
} from '../support/panel';

const NO_DATA_TIP = 'No data to preview. Visit this state, or add a fixture.';

const RECORDED = { disabled: false, tip: '', status: 'recorded context' };
const LIVE = { disabled: false, tip: '', status: 'live, recorded context' };
const NO_DATA = { disabled: true, tip: NO_DATA_TIP, status: "no recorded or fixture context, can't be previewed" };

/** Each row of the shown tree: whether it is disabled, the text of its tooltip, and its status words. */
function rows() {
  return Object.fromEntries(
    [...overlay().querySelectorAll<HTMLElement>('[data-leaf]')].map((row) => [
      row.dataset.leaf,
      {
        disabled: row.getAttribute('aria-disabled') === 'true',
        tip: row.querySelector('[role="tooltip"]')?.textContent ?? '',
        status: row.querySelector('[data-part="leaf-status"]')?.textContent?.replace(/^, /, ''),
      },
    ]),
  );
}

function previewed() {
  const { previewed, source } = panel();

  return { previewed, source, previews: previewCount() };
}

async function pressEnter(leaf: string): Promise<void> {
  const row = overlay().querySelector(`[data-leaf="${leaf}"]`);

  if (!row) {
    throw new Error(`The tree has no leaf ${leaf}.`);
  }

  fireEvent.keyDown(row, { key: 'Enter' });
  await flush();
}

test('a state with no data is disabled, its tooltip says why, and the warning on the States tab names it until the app visits it', async () => {
  const bank = createBank();
  const machine = createOrderMachine(bank);
  await mount(<Order machine={machine} />);
  await show(machine.id);
  const mounted = { rows: rows(), warnings: stateWarnings() };
  await press('order: submit');
  await answer(bank, 'reject');
  const failed = { rows: rows(), warnings: stateWarnings() };
  await press('order: retry');
  await answer(bank, 'resolve', 2);

  expect({ mounted, failed, visited: { rows: rows(), warnings: stateWarnings() } }).toEqual({
    mounted: {
      rows: { idle: LIVE, loading: NO_DATA, success: NO_DATA, error: NO_DATA },
      warnings: ['loading, success, error have no data to preview. Visit them in the app, or add them to defineFixtures().'],
    },
    failed: {
      rows: { idle: RECORDED, loading: RECORDED, success: NO_DATA, error: LIVE },
      warnings: ['success has no data to preview. Visit it in the app, or add it to defineFixtures().'],
    },
    visited: {
      rows: { idle: RECORDED, loading: RECORDED, success: LIVE, error: RECORDED },
      warnings: [],
    },
  });
});

test('a click or Enter on a disabled row does nothing, and a click on an enabled row previews it or releases it', async () => {
  const output = watchConsole();
  const machine = createOrderMachine(createBank());
  let commits = 0;
  await mount(
    <Order
      machine={machine}
      onCommit={() => {
        commits += 1;
      }}
    />,
  );
  await show(machine.id);
  await clickLeaf('success');
  const clicked = previewed();
  await pressEnter('success');
  const entered = previewed();
  await press('order: submit');
  const submitted = shownOrder();
  await clickLeaf('idle');
  const idle = { panel: previewed(), shown: shownOrder() };
  const before = commits;
  await clickLeaf('success');
  const kept = { panel: previewed(), commits: commits - before };
  await clickLeaf('idle');

  expect({ clicked, entered, submitted, idle, kept, released: previewed(), output }).toEqual({
    clicked: { previewed: [], source: 'none', previews: '' },
    entered: { previewed: [], source: 'none', previews: '' },
    // No preview is on, so the event reaches the real machine.
    submitted: { status: 'loading', orderId: 'o1' },
    idle: { panel: { previewed: ['idle'], source: 'recorded', previews: '1' }, shown: { status: 'idle' } },
    // The preview of idle stays, and the app renders nothing.
    kept: { panel: { previewed: ['idle'], source: 'recorded', previews: '1' }, commits: 0 },
    released: { previewed: [], source: 'none', previews: '' },
    output: { warn: [], error: [] },
  });
});

test('Live is disabled for another state, also when it has a recording, and enabled for the state that the machine is in', async () => {
  const output = watchConsole();
  const bank = createBank();
  const machine = createOrderMachine(bank);
  await mount(<Order machine={machine} />);
  await press('order: submit');
  await answer(bank, 'resolve');
  await preview(machine.id, ['loading']);
  const other = sources();
  await preview(machine.id, ['success']);
  const live = sources();
  await pickSource('live');

  expect({ other, live, picked: { panel: previewed(), shown: shownOrder() }, output }).toEqual({
    other: { recorded: 'selected', fixture: 'disabled', live: 'disabled' },
    live: { recorded: 'selected', fixture: 'disabled', live: 'enabled' },
    picked: {
      panel: { previewed: ['success'], source: 'live', previews: '1' },
      shown: { status: 'success', receipt: 'receipt of o1' },
    },
    output: { warn: [], error: [] },
  });
});

test('the warning on the States tab says when the machine is in a state that its definition doesn’t declare', async () => {
  const bank = createBank();
  const machine = createOrderMachine(bank);
  const view = render(page(<Order machine={machine} />));
  await flush();
  await press('order: submit');
  await answer(bank, 'reject');
  view.rerender(page(<Order machine={createOrderMachine(bank, machine.id, 'error')} />));
  await flush();
  await show(machine.id);

  expect(stateWarnings()).toEqual([
    'The machine is in a state that its definition does not declare. The console names the state. Add it to the states of the machine, or correct the handler that returns it.',
    'success has no data to preview. Visit it in the app, or add it to defineFixtures().',
  ]);
});

function createToggleMachine() {
  return createMachine({
    id: freshId('toggle'),
    initial: 'off',
    context: { count: 0 },
    states: { off: { on: { TOGGLE: 'on' } }, on: { on: { TOGGLE: 'off' } } },
  });
}

function Toggle({ machine }: { machine: ReturnType<typeof createToggleMachine> }) {
  const [snapshot, send] = useMachine(machine);

  return (
    <button type="button" onClick={() => send({ type: 'TOGGLE' })}>
      toggle: {stateText(snapshot.value)}
    </button>
  );
}

describe('an XState machine', () => {
  test('shows none of it: every row is enabled and has no tooltip, Live fits every state, and no warning shows', async () => {
    const machine = createToggleMachine();
    await mount(<Toggle machine={machine} />);
    await show(machine.id);
    const mounted = { rows: rows(), warnings: stateWarnings() };
    await press('toggle: off');
    await press('toggle: on');
    await preview(machine.id, ['on']);

    expect({ mounted, sources: sources(), shown: screen.getByRole('button', { name: /^toggle/ }).textContent }).toEqual({
      mounted: {
        rows: {
          off: LIVE,
          // The live context fits every state of an XState machine.
          on: { disabled: false, tip: '', status: 'no recorded or fixture context' },
        },
        warnings: [],
      },
      sources: { recorded: 'selected', fixture: 'disabled', live: 'enabled' },
      shown: 'toggle: on',
    });
  });
});

describe('Copy context', () => {
  test('copies the state object of the shown state, live or previewed, as indented JSON', async () => {
    const machine = createOrderMachine(createBank());
    await mount(<Order machine={machine} />);
    await press('order: submit');
    await show(machine.id);
    const live = await copy('Copy context');
    await preview(machine.id, ['idle']);
    const previewing = await copy('Copy context');

    // jsdom has no clipboard, so the status always says the copy failed.
    expect({ live, previewing, labels: copyButtons() }).toEqual({
      live: { copied: [JSON.stringify({ status: 'loading', orderId: 'o1' }, null, 2)], status: 'Not copied. Allow clipboard access.' },
      previewing: { copied: [JSON.stringify({ status: 'idle' }, null, 2)], status: 'Not copied. Allow clipboard access.' },
      labels: ['Copy JSON: Copy JSON', 'Copy context: Not copied. Allow clipboard access.'],
    });
  });

  test('copies the context of an XState machine, which is the value of `context` in its fixture', async () => {
    const machine = createToggleMachine();
    await mount(<Toggle machine={machine} />);
    await show(machine.id);

    expect((await copy('Copy context')).copied).toEqual([JSON.stringify({ count: 0 }, null, 2)]);
  });
});
