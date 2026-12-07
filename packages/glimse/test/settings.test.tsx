import { fireEvent, render } from '@testing-library/react';
import { Glimse } from 'glimse';
import { useMachine } from 'glimse/xstate';
import { describe, expect, test } from 'vitest';
import { createMachine, setup, type AnyStateMachine } from 'xstate';
import { barAt, corner, dock } from './support/drag';
import { cornerButton, flush, freshId, isOpen, overlay, pressTool, show, shownMachine, toolbar } from './support/panel';
import { SETTINGS_KEY, stored } from './support/settings';

type CheckoutContext = { note: string };

type CheckoutEvent = { type: 'EXPRESS' } | { type: 'STANDARD' };

function createCheckoutMachine() {
  // SAFETY: XState reads the types of setup() only at compile time. It never reads these values.
  return setup({
    types: { context: {} as CheckoutContext, events: {} as CheckoutEvent },
  }).createMachine({
    id: freshId('checkout'),
    type: 'parallel',
    context: { note: 'live' },
    states: {
      shipping: {
        initial: 'standard',
        on: { EXPRESS: '.express', STANDARD: '.standard' },
        states: { standard: {}, express: {} },
      },
      payment: { initial: 'editing', states: { editing: {}, error: {}, success: { type: 'final' } } },
    },
  });
}

function createToggleMachine() {
  return createMachine({ id: freshId('toggle'), initial: 'off', states: { off: {}, on: {} } });
}

function Checkout({ machine }: { machine: AnyStateMachine }) {
  const [, send] = useMachine(machine);

  return (
    <>
      <button type="button" onClick={() => send({ type: 'EXPRESS' })}>
        Express
      </button>
      <button type="button" onClick={() => send({ type: 'STANDARD' })}>
        Standard
      </button>
    </>
  );
}

function Run({ machine }: { machine: AnyStateMachine }) {
  useMachine(machine);

  return null;
}

async function click(element: Element): Promise<void> {
  fireEvent.click(element);
  await flush();
}

function button(label: string): HTMLButtonElement {
  const found = [...overlay().querySelectorAll<HTMLButtonElement>('button')].find(
    (candidate) => candidate.getAttribute('aria-label') === label || candidate.textContent === label,
  );

  if (!found) throw new Error(`The overlay has no ${label} button.`);

  return found;
}

function look() {
  const { position, theme } = overlay().querySelector<HTMLElement>('[data-position]')?.dataset ?? {};

  return { corner: position, theme };
}

function settingSelect(label: string): HTMLSelectElement {
  const found = overlay().querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`);

  if (!found) throw new Error(`The settings page has no ${label} select.`);

  return found;
}

/** The value of a setting, and the label that its picker shows over the select. */
function setting(label: string) {
  const select = settingSelect(label);

  return { value: select.value, shown: select.parentElement?.firstChild?.textContent };
}

async function choose(label: string, value: string): Promise<void> {
  fireEvent.change(settingSelect(label), { target: { value } });
  await flush();
}

/** The place of the toolbar: its layout corner, its dock and its box. */
function placed() {
  return { corner: corner(), dock: dock(), box: barAt() };
}

describe('settings', () => {
  test('the overlay remembers whether it is open and the shown machine, until Back shows the list', async () => {
    const checkout = createCheckoutMachine();
    const toggle = createToggleMachine();

    const page = () => (
      <>
        <Checkout machine={checkout} />
        <Run machine={toggle} />
        <Glimse />
      </>
    );

    const { unmount } = render(page());
    await flush();
    const first = isOpen();
    await click(cornerButton());
    await show(toggle.id);
    const saved = stored();
    unmount();

    const second = render(page());
    await flush();
    const reloaded = { open: isOpen(), machine: shownMachine() };
    await click(button('Back'));
    second.unmount();
    render(page());
    await flush();
    expect({ first, saved, reloaded, back: { saved: stored(), machine: shownMachine() } }).toEqual({
      first: false,
      saved: { v: 1, open: true, machine: toggle.id },
      reloaded: { open: true, machine: toggle.id },
      back: { saved: { v: 1, open: true }, machine: 'none' },
    });
  });

  test('a stored corner applies only while the position prop is the one the user moved away from', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, position: 'top-left', positionDefault: 'bottom-right' }));
    const { rerender } = render(<Glimse />);
    await flush();

    const corners = [look().corner];
    rerender(<Glimse position="top-right" />);
    corners.push(look().corner);
    rerender(<Glimse position="bottom-right" />);
    corners.push(look().corner);
    expect(corners).toEqual(['top-left', 'top-right', 'top-left']);
  });

  test('without a stored corner, the position prop places the overlay', async () => {
    render(<Glimse position="top-right" />);
    await flush();
    expect(look().corner).toBe('top-right');
  });

  test('the position select on the settings page moves the toolbar and the panel, and a reload keeps the position', async () => {
    const { unmount } = render(<Glimse defaultOpen />);
    await flush();
    await pressTool('Settings');
    const before = { corner: look().corner, selected: settingSelect('Position').value };
    await choose('Position', 'center-left');
    const after = { corner: look().corner, selected: settingSelect('Position').value, page: toolbar().page, saved: stored() };
    unmount();
    render(<Glimse />);
    await flush();

    expect({ before, after, reloaded: look().corner }).toEqual({
      before: { corner: 'bottom-right', selected: 'bottom-right' },
      after: {
        corner: 'center-left',
        selected: 'center-left',
        page: 'settings',
        saved: { v: 1, open: true, position: 'center-left', positionDefault: 'bottom-right' },
      },
      reloaded: 'center-left',
    });
  });

  describe('the dock select', () => {
    test('Free keeps the toolbar where it is and stores its spot, Position shows Custom, and a slot turns Snap on again', async () => {
      render(<Glimse defaultOpen />);
      await flush();
      await pressTool('Settings');
      const before = placed();
      await choose('Dock', 'free');
      const free = { ...placed(), dockSetting: setting('Dock'), positionSetting: setting('Position'), saved: stored() };
      await choose('Position', 'top-left');
      const snapped = { ...placed(), dockSetting: setting('Dock'), positionSetting: setting('Position'), saved: stored() };

      expect({ before, free, snapped }).toEqual({
        before: { corner: 'bottom-right', dock: undefined, box: { x: 605, y: 544 } },
        free: {
          corner: 'bottom-right',
          dock: 'free',
          box: { x: 605, y: 544 },
          dockSetting: { value: 'free', shown: 'Free' },
          positionSetting: { value: 'custom', shown: 'Custom' },
          saved: { v: 1, open: true, position: { corner: 'bottom-right', x: 16, y: 16 }, positionDefault: 'bottom-right' },
        },
        snapped: {
          corner: 'top-left',
          dock: undefined,
          box: { x: 16, y: 16 },
          dockSetting: { value: 'snap', shown: 'Snap' },
          positionSetting: { value: 'top-left', shown: 'Top left' },
          saved: { v: 1, open: true, position: 'top-left', positionDefault: 'bottom-right' },
        },
      });
    });

    test('Snap moves a free toolbar to the nearest slot', async () => {
      const spot = { corner: 'top-left', x: 300, y: 40 };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, open: true, position: spot, positionDefault: 'bottom-right' }));
      render(<Glimse />);
      await flush();
      await pressTool('Settings');
      const before = placed();
      await choose('Dock', 'snap');

      expect({ before, after: { ...placed(), saved: stored() } }).toEqual({
        before: { corner: 'top-left', dock: 'free', box: { x: 300, y: 40 } },
        after: {
          corner: 'top-center',
          dock: undefined,
          box: { x: 310.5, y: 16 },
          saved: { v: 1, open: true, position: 'top-center', positionDefault: 'bottom-right' },
        },
      });
    });

    test.each([
      { side: 'center-left', before: { x: 16, y: 210.5 }, spot: { corner: 'bottom-left', x: 16, y: 280 }, box: { x: 16, y: 280 } },
      { side: 'center-right', before: { x: 744, y: 210.5 }, spot: { corner: 'bottom-right', x: 16, y: 280 }, box: { x: 605, y: 280 } },
    ])('Free makes the vertical toolbar at $side horizontal, with the same gap to its side and the same center height', async ({ side, before, spot, box }) => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ v: 1, open: true, position: side, positionDefault: 'bottom-right' }));
      render(<Glimse />);
      await flush();
      await pressTool('Settings');
      const vertical = placed();
      await choose('Dock', 'free');

      expect({ vertical, free: { ...placed(), saved: stored() } }).toEqual({
        vertical: { corner: side, dock: undefined, box: before },
        free: {
          corner: spot.corner,
          dock: 'free',
          box,
          saved: { v: 1, open: true, position: spot, positionDefault: 'bottom-right' },
        },
      });
    });
  });

  // jsdom has no matchMedia, so the theme of the system is dark.
  test('the theme select on the settings page sets the theme of the toolbar and the panel, and a reload keeps the theme', async () => {
    const { unmount } = render(<Glimse defaultOpen />);
    await flush();
    await pressTool('Settings');
    const before = { theme: look().theme, setting: setting('Theme') };
    await choose('Theme', 'light');
    const after = { theme: look().theme, setting: setting('Theme'), page: toolbar().page, saved: stored() };
    unmount();

    render(<Glimse />);
    await flush();
    await pressTool('Settings');
    const reloaded = { theme: look().theme, setting: setting('Theme') };
    await choose('Theme', 'system');
    const back = { theme: look().theme, setting: setting('Theme'), saved: stored() };

    expect({ before, after, reloaded, back }).toEqual({
      before: { theme: 'dark', setting: { value: 'system', shown: 'System' } },
      after: {
        theme: 'light',
        setting: { value: 'light', shown: 'Light' },
        page: 'settings',
        saved: { v: 1, open: true, theme: 'light' },
      },
      reloaded: { theme: 'light', setting: { value: 'light', shown: 'Light' } },
      back: { theme: 'dark', setting: { value: 'system', shown: 'System' }, saved: { v: 1, open: true, theme: 'system' } },
    });
  });

  test('the Pick opens select on the settings page stores where a pick opens the panel, and a reload keeps it', async () => {
    const { unmount } = render(<Glimse defaultOpen />);
    await flush();
    await pressTool('Settings');
    const choices = [...settingSelect('Pick opens').options].map((option) => option.textContent);
    const before = setting('Pick opens');
    await choose('Pick opens', 'toolbar');
    const after = { setting: setting('Pick opens'), saved: stored() };
    unmount();

    render(<Glimse />);
    await flush();
    await pressTool('Settings');

    expect({ choices, before, after, reloaded: setting('Pick opens') }).toEqual({
      choices: ['Beside', 'Toolbar'],
      before: { value: 'beside', shown: 'Beside' },
      after: { setting: { value: 'toolbar', shown: 'Toolbar' }, saved: { v: 1, open: true, pick: 'toolbar' } },
      reloaded: { value: 'toolbar', shown: 'Toolbar' },
    });
  });

  // The test setup of an app can give the page a matchMedia with only a part of the browser API.
  test.each([
    { gives: 'a list with only the old listener methods', list: { matches: false, addListener() {}, removeListener() {} }, theme: 'light' },
    { gives: 'no list', list: undefined, theme: 'dark' },
  ])('the overlay shows on a page whose matchMedia gives $gives', async ({ list, theme }) => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => list });

    try {
      render(<Glimse />);
      await flush();
      expect(look()).toEqual({ corner: 'bottom-right', theme });
    } finally {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  test('defaultOpen applies until the user opens or closes the toolbar', async () => {
    const { unmount } = render(<Glimse defaultOpen />);
    await flush();
    const first = { open: isOpen(), saved: stored() };
    await click(cornerButton());
    unmount();

    render(<Glimse defaultOpen />);
    await flush();
    expect({ first, reloaded: isOpen() }).toEqual({ first: { open: true, saved: null }, reloaded: false });
  });

  describe('stored settings the overlay can’t use', () => {
    test.each([
      [
        'invalid fields next to valid ones',
        '{"v":1,"open":true,"position":"middle","positionDefault":"bottom-right","pick":"nowhere","theme":"blue","machine":""}',
        { open: true, corner: 'bottom-right' },
        { v: 1, open: false },
      ],
      [
        'a corner without the position prop it was chosen over',
        '{"v":1,"open":"yes","position":"top-left"}',
        { open: false, corner: 'bottom-right' },
        { v: 1, open: true },
      ],
      [
        'a free spot whose corner is not a corner',
        '{"v":1,"open":true,"position":{"corner":"center-left","x":16,"y":16},"positionDefault":"bottom-right"}',
        { open: true, corner: 'bottom-right' },
        { v: 1, open: false },
      ],
      [
        'a free spot with an offset that is not a finite number',
        '{"v":1,"open":true,"position":{"corner":"top-left","x":1e999,"y":16},"positionDefault":"bottom-right"}',
        { open: true, corner: 'bottom-right' },
        { v: 1, open: false },
      ],
      [
        'another version',
        '{"v":2,"open":true,"position":"top-left","positionDefault":"bottom-right"}',
        { open: false, corner: 'bottom-right' },
        { v: 1, open: true },
      ],
    ])('%s: the overlay keeps what it can, and the next change replaces them', async (_name, raw, shown, saved) => {
      localStorage.setItem(SETTINGS_KEY, raw);
      render(<Glimse />);
      await flush();

      const before = { open: isOpen(), corner: look().corner };
      await click(cornerButton());
      expect({ before, saved: stored() }).toEqual({ before: shown, saved });
    });
  });
});
