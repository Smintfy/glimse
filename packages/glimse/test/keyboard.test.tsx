import { fireEvent, render, screen } from '@testing-library/react';
import { Glimse } from 'glimse';
import { useMachine } from 'glimse/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createMachine, setup } from 'xstate';
import type { AnyStateMachine } from 'xstate';
import { mount } from './support/app';
import { watchConsole } from './support/console';
import {
  flush,
  focused,
  freshId,
  isOpen,
  overlay,
  panel,
  pressTool,
  preview,
  previewCount,
  show,
  shownMachine,
  tabs,
  toggleState,
  tooltip,
} from './support/panel';

const ALT_S = { key: 's', code: 'KeyS', altKey: true };

async function press(init: KeyboardEventInit, target: Window | Element = window) {
  fireEvent.keyDown(target, init);
  await flush();
}

function createCheckoutMachine() {
  return createMachine({
    id: freshId('checkout'),
    type: 'parallel',
    states: {
      shipping: { initial: 'standard', states: { standard: {}, express: {} } },
      payment: { initial: 'editing', states: { editing: {}, processing: {}, error: {}, success: { type: 'final' } } },
    },
  });
}

function createToggleMachine() {
  return createMachine({ id: freshId('toggle'), initial: 'off', states: { off: {}, on: {} } });
}

function Run({ machine }: { machine: AnyStateMachine }) {
  useMachine(machine);

  return null;
}

function focusedInOverlay(): HTMLElement {
  const found = overlay().activeElement;

  // oxlint-disable-next-line @nkzw/no-instanceof -- jsdom has one window, so the class check is exact.
  if (!(found instanceof HTMLElement)) {
    throw new Error('Nothing in the overlay has focus.');
  }

  return found;
}

/** The id of the row of the tree with focus: a leaf, or a state with states in it. */
function focusedState(): string {
  const row = focused(HTMLElement);

  return row?.dataset.leaf ?? row?.dataset.group ?? 'none';
}

/** The keys of the states with states in them that are open. */
function openStates(): string {
  return [...overlay().querySelectorAll<HTMLElement>('[role="treeitem"][aria-expanded="true"]')]
    .map((state) => state.getAttribute('aria-label'))
    .join(', ');
}

function tabStop(): HTMLElement {
  const stop = overlay().querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');

  if (!stop) {
    throw new Error('The tree has no tab stop.');
  }

  return stop;
}

function tabStops(): string {
  return [...overlay().querySelectorAll<HTMLElement>('[role="treeitem"][tabindex="0"]')]
    .map((stop) => stop.dataset.leaf ?? stop.dataset.group)
    .join(', ');
}

function control(selector: string): HTMLElement {
  const found = overlay().querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`Nothing in the overlay matches ${selector}.`);
  }

  return found;
}

function focusedRow(): string {
  const row = focused(HTMLElement);

  if (!row?.hasAttribute('data-row')) {
    return 'none';
  }

  return row.dataset.machine ?? row.querySelector('[data-part="row-label"]')?.textContent ?? '';
}

async function click(element: Element): Promise<void> {
  fireEvent.click(element);
  await flush();
}

test('Alt+S opens the panel and closes it again, by its physical key too, as Alt+S types ß on macOS', async () => {
  render(<Glimse />);
  await flush();

  const open: Array<boolean> = [];

  for (const init of [
    ALT_S,
    ALT_S,
    { key: 'ß', code: 'KeyS', altKey: true },
    { key: 'S', code: 'KeyS', altKey: true },
    // Another modifier or another key does nothing.
    { key: 's', code: 'KeyS' },
    { key: 's', code: 'KeyS', altKey: true, shiftKey: true },
    { key: 'd', code: 'KeyD', altKey: true },
  ]) {
    await press(init);
    open.push(isOpen());
  }

  expect(open).toEqual([true, false, true, false, false, false, false]);
});

describe('the shortcut prop', () => {
  test.each([
    ['Shift + Ctrl + 1', { key: '1', code: 'Digit1', ctrlKey: true, shiftKey: true }],
    ['cmd+option+esc', { key: 'Escape', code: 'Escape', metaKey: true, altKey: true }],
    ['mod+k', { key: 'k', code: 'KeyK', ctrlKey: true }],
  ])('takes modifiers in any case and order, and their aliases: %s', async (shortcut, init) => {
    render(<Glimse shortcut={shortcut} />);
    await flush();

    await press(init);
    expect(isOpen()).toBe(true);
  });

  test('an unknown modifier or a missing key turns the shortcut off with a warning, and false turns it off without one', async () => {
    const output = watchConsole();
    const { rerender } = render(<Glimse shortcut="hyper+s" />);
    await flush();
    rerender(<Glimse shortcut="alt+" />);
    await flush();
    rerender(<Glimse shortcut={false} />);
    await flush();

    await press(ALT_S);
    expect({ open: isOpen(), warnings: output.warn }).toEqual({
      open: false,
      warnings: [
        '[glimse] Ignoring the shortcut "hyper+s": expected something like "alt+s".',
        '[glimse] Ignoring the shortcut "alt+": expected something like "alt+s".',
      ],
    });
  });

  test('the tooltip of the corner button names the shortcut on the tile and on the open toolbar, as Windows and Linux write it', async () => {
    const { rerender } = render(<Glimse />);
    await flush();

    const tooltips = (shortcut: string | false | undefined) => {
      rerender(<Glimse shortcut={shortcut} />);
      const tile = tooltip('corner');
      rerender(<Glimse defaultOpen shortcut={shortcut} />);

      return { tile, open: tooltip('corner') };
    };

    expect([undefined, 'ctrl+shift+d', 'shift+mod+cmd+esc', false as const].map(tooltips)).toEqual([
      { tile: 'Glimse Alt+S', open: 'Close Alt+S' },
      { tile: 'Glimse Ctrl+Shift+D', open: 'Close Ctrl+Shift+D' },
      { tile: 'Glimse Ctrl+Shift+Super+Esc', open: 'Close Ctrl+Shift+Super+Esc' },
      { tile: 'Glimse', open: 'Close' },
    ]);
  });
});

const focusLabel = () => focusedInOverlay().getAttribute('aria-label') ?? focusedRow();

describe('focus', () => {
  test('opening with the shortcut puts focus on the tree, and closing gives it back where the shortcut was pressed', async () => {
    const machine = createCheckoutMachine();
    localStorage.setItem('glimse:ui', JSON.stringify({ v: 1, machine: machine.id }));
    render(
      <>
        <Run machine={machine} />
        <button type="button">Pay</button>
        <Glimse />
      </>,
    );
    await flush();
    const pay = screen.getByRole('button', { name: 'Pay' });
    pay.focus();

    await press(ALT_S, pay);
    const opened = { open: isOpen(), focus: focusedState() };
    await press(ALT_S, focusedInOverlay());
    expect({ opened, closed: { open: isOpen(), focus: document.activeElement?.textContent } }).toEqual({
      opened: { open: true, focus: 'shipping.standard' },
      closed: { open: false, focus: 'Pay' },
    });
  });

  test('opening on the machine list puts focus on its first row, a machine page on its tree, the settings page on the panel, and Back on the row that opened it', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();
    render(
      <>
        <Run machine={checkout} />
        <Run machine={toggle} />
        <Glimse />
      </>,
    );
    await flush();
    await press(ALT_S);
    const first = focusedRow();
    await press({ key: 'ArrowDown' }, focusedInOverlay());

    await click(focusedInOverlay());
    const opened = { machine: shownMachine(), focus: focusedState() };
    await click(control('button[aria-label="Back"]'));
    const back = focusedRow();
    await pressTool('Settings');
    const settings = focused(HTMLElement)?.dataset.page;
    await pressTool('Machines');
    expect({ first, opened, back, settings, backFromSettings: focusedRow() }).toEqual({
      first: checkout.id,
      opened: { machine: toggle.id, focus: 'off' },
      back: toggle.id,
      settings: 'settings',
      backFromSettings: checkout.id,
    });
  });

  test('the Keyboard shortcuts row opens its page with focus in the panel, and Back puts focus on the row', async () => {
    render(<Glimse />);
    await flush();
    await press(ALT_S);
    await pressTool('Settings');
    await click(control('[data-part="shortcuts"]'));
    const opened = { page: focused(HTMLElement)?.dataset.page, title: control('[data-page] h2').textContent };
    await click(control('button[aria-label="Back"]'));
    const back = { page: control('[data-page]').dataset.page, focus: focusedInOverlay().dataset.part };

    expect({ opened, back }).toEqual({
      opened: { page: 'shortcuts', title: 'Keyboard shortcuts' },
      back: { page: 'settings', focus: 'shortcuts' },
    });
  });

  test('a tool that hides the panel takes the focus from it, and a tool that shows the panel puts focus in it', async () => {
    const toggle = createToggleMachine();
    await mount(<Run machine={toggle} />);
    control('[data-row]').focus();

    const seen = [focusLabel()];

    for (const tool of ['Machines', 'Machines', 'Settings', 'Settings'] as const) {
      await pressTool(tool);
      seen.push(`${tool}: ${focusedInOverlay().dataset.page ?? focusLabel()}`);
    }

    expect(seen).toEqual([toggle.id, 'Machines: Machines', `Machines: ${toggle.id}`, 'Settings: settings', 'Settings: Settings']);
  });

  test('a control that goes away with its press, Release all or a tool that the shortcut hides, moves focus to the tree or the corner button', async () => {
    const toggle = createToggleMachine();
    await mount(<Run machine={toggle} />);
    await preview(toggle.id, ['on']);
    const release = control('[data-row="release"]');
    release.focus();

    await click(release);
    const released = { role: focused(HTMLElement)?.getAttribute('role') ?? 'none', state: focusedState() };
    control('[data-tool="settings"]').focus();
    await press(ALT_S, focusedInOverlay());

    expect({ released, closed: { open: isOpen(), focus: focused(HTMLElement)?.dataset.tool ?? 'none' } }).toEqual({
      released: { role: 'treeitem', state: 'on' },
      closed: { open: false, focus: 'corner' },
    });
  });

  test('a click on another page leaves focus outside the panel where it is', async () => {
    const machine = createCheckoutMachine();
    await mount(
      <>
        <Run machine={machine} />
        <button type="button">Pay</button>
      </>,
    );
    screen.getByRole('button', { name: 'Pay' }).focus();

    await show(machine.id);
    expect({ machine: shownMachine(), focus: document.activeElement?.textContent }).toEqual({
      machine: machine.id,
      focus: 'Pay',
    });
  });
});

const tabStep = (key: string) =>
  `${key}: ${tabs().selected.join(',')} on ${shownMachine()}, focus ${focusedInOverlay().textContent}, stops ${tabStops()}, previewed [${panel().previewed.join(',')}]`;

const tipAndPreviews = () => ({
  tip: overlay().querySelector('[role="tooltip"][data-open]')?.getAttribute('data-for') ?? 'none',
  previews: previewCount(),
});

describe('in the panel', () => {
  test('arrows, Home and End move through the rows, Enter previews or releases a leaf, and Escape releases all', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();
    await mount(
      <>
        <Run machine={checkout} />
        <Run machine={checkout} />
        <Run machine={toggle} />
      </>,
    );
    await preview(toggle.id, ['on']);
    await show(checkout.id);
    tabStop().focus();

    const step = (key: string) => {
      const bubble = control('button[aria-expanded]').getAttribute('aria-label');

      return `${key}: focus ${focusedState()}, stops ${tabStops()}, previewed [${panel().previewed.join(',')}], ${bubble}`;
    };

    const steps = [step('start')];

    // A control keeps the keys that it handles itself.
    // Arrows change a select, and Enter clicks a button.
    const keys: Array<[string, HTMLElement?]> = [
      ['ArrowDown'],
      ['ArrowDown'],
      ['ArrowUp'],
      ['ArrowDown', control('select[aria-label="Instance"]')],
      ['Enter', control('button[aria-label="Back"]')],
      ['End'],
      ['Enter'],
      ['Enter'],
      ['Home'],
      ['ArrowDown'],
      ['Enter'],
      ['Escape'],
    ];

    for (const [key, target] of keys) {
      await press({ key }, target ?? focusedInOverlay());
      steps.push(step(target ? `${key} on ${target.localName}` : key));
    }

    expect(steps).toEqual([
      'start: focus shipping.standard, stops shipping.standard, previewed [], Glimse, 1 preview active',
      'ArrowDown: focus shipping.express, stops shipping.express, previewed [], Glimse, 1 preview active',
      'ArrowDown: focus payment, stops payment, previewed [], Glimse, 1 preview active',
      'ArrowUp: focus shipping.express, stops shipping.express, previewed [], Glimse, 1 preview active',
      'ArrowDown on select: focus shipping.express, stops shipping.express, previewed [], Glimse, 1 preview active',
      'Enter on button: focus shipping.express, stops shipping.express, previewed [], Glimse, 1 preview active',
      'End: focus payment.success, stops payment.success, previewed [], Glimse, 1 preview active',
      'Enter: focus payment.success, stops payment.success, previewed [payment.success], Glimse, 2 previews active',
      'Enter: focus payment.success, stops payment.success, previewed [], Glimse, 1 preview active',
      'Home: focus shipping, stops shipping, previewed [], Glimse, 1 preview active',
      'ArrowDown: focus shipping.standard, stops shipping.standard, previewed [], Glimse, 1 preview active',
      'Enter: focus shipping.standard, stops shipping.standard, previewed [shipping.standard], Glimse, 2 previews active',
      'Escape: focus shipping.standard, stops shipping.standard, previewed [], Glimse',
    ]);
  });

  test('a state with states in it is a row: ← closes it or goes to its state, → opens it or goes into it, and Enter toggles it', async () => {
    const checkout = createCheckoutMachine();
    await mount(<Run machine={checkout} />);
    await show(checkout.id);
    await toggleState('shipping');
    tabStop().focus();

    const seen = [`start: ${focusedState()}, open [${openStates()}]`];

    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'Enter', 'End', 'ArrowLeft']) {
      await press({ key }, focusedInOverlay());
      seen.push(`${key}: ${focusedState()}, open [${openStates()}]`);
    }

    expect(seen).toEqual([
      'start: shipping, open [payment]',
      'ArrowDown: payment, open [payment]',
      'ArrowUp: shipping, open [payment]',
      'ArrowRight: shipping, open [shipping, payment]',
      'ArrowRight: shipping.standard, open [shipping, payment]',
      'ArrowLeft: shipping, open [shipping, payment]',
      'ArrowLeft: shipping, open [payment]',
      'Enter: shipping, open [shipping, payment]',
      'End: payment.success, open [shipping, payment]',
      'ArrowLeft: payment, open [shipping, payment]',
    ]);
  });

  test('Enter that releases the leaf with focus keeps the tab stop on that leaf', async () => {
    const checkout = createCheckoutMachine();
    await mount(<Run machine={checkout} />);
    await preview(checkout.id, ['payment.error']);
    // The page opens again with the previewed leaf as its tab stop, before a click or a key moves the tab stop.
    await pressTool('Machines');
    await show(checkout.id);
    tabStop().focus();
    const before = `focus ${focusedState()}, stops ${tabStops()}`;
    await press({ key: 'Enter' }, focusedInOverlay());

    expect({ before, after: `focus ${focusedState()}, stops ${tabStops()}, previewed [${panel().previewed.join(',')}]` }).toEqual({
      before: 'focus payment.error, stops payment.error',
      after: 'focus payment.error, stops payment.error, previewed []',
    });
  });

  test('arrows, Home and End move through the rows of the machine list', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();
    await mount(
      <>
        <Run machine={checkout} />
        <Run machine={toggle} />
      </>,
    );
    await preview(toggle.id, ['on']);
    await click(control('button[aria-label="Back"]'));
    control('[data-row]').focus();

    const seen = [focusedRow()];

    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
      await press({ key }, focusedInOverlay());
      seen.push(`${key}: ${focusedRow()}`);
    }

    expect(seen).toEqual([
      checkout.id,
      `ArrowDown: ${toggle.id}`,
      'ArrowDown: Release all',
      'ArrowDown: Release all',
      `ArrowUp: ${toggle.id}`,
      `Home: ${checkout.id}`,
      'End: Release all',
    ]);
  });

  test('← and → move through the tabs and wrap around, and on another tab the tree takes no arrow and no Enter', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();
    await mount(
      <>
        <Run machine={checkout} />
        <Run machine={toggle} />
      </>,
    );
    await show(checkout.id);
    control('[role="tab"][aria-selected="true"]').focus();

    const steps = [];

    // Enter on a tab is a click on it, so the page gets this Enter.
    // ] goes to the next machine and keeps the tab.
    const keys: Array<[string, (() => HTMLElement)?]> = [
      ['ArrowRight'],
      ['ArrowDown'],
      ['Enter', () => control('[data-instance]')],
      [']'],
      ['ArrowLeft'],
      ['ArrowLeft'],
    ];

    for (const [key, target] of keys) {
      await press({ key }, target?.() ?? focusedInOverlay());
      steps.push(tabStep(key));
    }

    // The tree is hidden, so the selected tab takes the focus when the panel opens.
    await press(ALT_S);
    await press(ALT_S);
    steps.push(tabStep('reopened'));
    expect(steps).toEqual([
      `ArrowRight: Context on ${checkout.id}, focus Context, stops shipping.standard, previewed []`,
      `ArrowDown: Context on ${checkout.id}, focus Context, stops shipping.standard, previewed []`,
      `Enter: Context on ${checkout.id}, focus Context, stops shipping.standard, previewed []`,
      `]: Context on ${toggle.id}, focus Context, stops off, previewed []`,
      `ArrowLeft: States on ${toggle.id}, focus States, stops off, previewed []`,
      `ArrowLeft: Events on ${toggle.id}, focus Events, stops off, previewed []`,
      `reopened: Events on ${toggle.id}, focus Events, stops off, previewed []`,
    ]);
  });

  test('Esc closes a tooltip that shows, and only a second Esc releases the previews', async () => {
    const toggle = createToggleMachine();
    await mount(<Run machine={toggle} />);
    await preview(toggle.id, ['on']);
    const tool = control('[data-tool="settings"]');
    // The tooltip shows after the pointer rests on the tool for 400 ms.
    fireEvent.pointerOver(tool, { pointerType: 'mouse' });
    await new Promise((resolve) => {
      setTimeout(resolve, 450);
    });
    await flush();

    const shown = tipAndPreviews();
    await press({ key: 'Escape' }, tool);
    const first = tipAndPreviews();
    await press({ key: 'Escape' }, tool);

    expect({ shown, first, second: tipAndPreviews() }).toEqual({
      shown: { tip: 'settings', previews: '1' },
      first: { tip: 'none', previews: '1' },
      second: { tip: 'none', previews: '' },
    });
  });

  test('[ and ] show the previous and next machine, wrap around, and keep focus on the tab stop of the tree', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();
    const fetcher = createMachine({ id: freshId('fetcher'), initial: 'loading', states: { loading: {}, failed: {} } });

    const parent = setup({ actors: { fetcher } }).createMachine({
      id: freshId('parent'),
      initial: 'active',
      states: { active: { invoke: { id: 'load', src: 'fetcher' } } },
    });

    await mount(
      <>
        <Run machine={checkout} />
        <Run machine={toggle} />
        <Run machine={parent} />
      </>,
    );
    await show(checkout.id);
    tabStop().focus();

    const seen = [];

    for (const key of [']', '[', '[']) {
      await press({ key }, focusedInOverlay());
      seen.push(`${key}: ${shownMachine()} at ${focusedState()}`);
    }

    expect(seen).toEqual([
      `]: ${toggle.id} at off`,
      `[: ${checkout.id} at shipping.standard`,
      `[: ${fetcher.id} at loading`,
    ]);
  });
});

test('a press in a text field types, also inside another shadow root, so it never toggles the panel', async () => {
  render(
    <>
      <input aria-label="text" />
      <textarea aria-label="area" />
      <div contentEditable suppressContentEditableWarning>
        <span>inside editable</span>
      </div>
      <input aria-label="box" type="checkbox" />
      <button type="button">button</button>
      <Glimse />
    </>,
  );
  await flush();
  const host = document.createElement('div');
  const shadowInput = document.createElement('input');
  host.attachShadow({ mode: 'open' }).append(shadowInput);
  document.body.append(host);
  onTestFinished(() => {
    host.remove();
  });

  const toggled: Record<string, boolean> = {};

  const fields = {
    text: screen.getByLabelText('text'),
    area: screen.getByLabelText('area'),
    editable: screen.getByText('inside editable'),
    shadowInput,
    box: screen.getByLabelText('box'),
    button: screen.getByRole('button', { name: 'button' }),
  };

  for (const [name, field] of Object.entries(fields)) {
    const before = isOpen();
    await press(ALT_S, field);
    toggled[name] = isOpen() !== before;
  }

  expect(toggled).toEqual({ text: false, area: false, editable: false, shadowInput: false, box: true, button: true });
});
