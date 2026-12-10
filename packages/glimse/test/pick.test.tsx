import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { defineReducerMachine, useMachineReducer } from 'glimse/reducer';
import type { ReducerMachine } from 'glimse/reducer';
import { useMachine } from 'glimse/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createMachine } from 'xstate';
import type { AnyStateMachine } from 'xstate';
import { mount, page } from './support/app';
import {
  flush,
  focused,
  freshId,
  instanceKeys,
  overlay,
  pressTool,
  preview,
  previewCount,
  show,
  shownKey,
  shownMachine,
  tabs,
  toolbar,
} from './support/panel';

type LightState = { status: 'off' } | { status: 'on' };

type LightEvent = { type: 'TOGGLE' };

type LightMachine = ReducerMachine<LightState, LightEvent, 'status'>;

function createLight(): LightMachine {
  return defineReducerMachine<LightState, LightEvent>()({
    id: freshId('light'),
    discriminant: 'status',
    states: {
      off: { on: { TOGGLE: () => ({ status: 'on' }) } },
      on: { on: { TOGGLE: () => ({ status: 'off' }) } },
    },
  });
}

function createDoor(): AnyStateMachine {
  return createMachine({ id: freshId('door'), initial: 'closed', states: { closed: {}, open: {} } });
}

interface PartProps {
  name: string;
  disabled?: boolean;
  children?: ReactNode;
}

/** A component that a reducer machine drives: a region with a button, and the children in it. */
function Light({ machine, name, disabled = false, children }: PartProps & { machine: LightMachine }) {
  const [state, dispatch] = useMachineReducer(machine, { status: 'off' }, { debug: { disabled } });

  return (
    <section aria-label={name}>
      <button type="button" onClick={() => dispatch({ type: 'TOGGLE' })}>
        {`${name} is ${state.status}`}
      </button>
      {children}
    </section>
  );
}

/** A component that an XState machine drives. */
function Door({ machine, name, disabled = false, children }: PartProps & { machine: AnyStateMachine }) {
  const [snapshot] = useMachine(machine, { debug: { disabled } });

  return (
    <section aria-label={name}>
      <button type="button">{`${name} is ${String(snapshot.value)}`}</button>
      {children}
    </section>
  );
}

/** A component that returns a fragment. Each click on its second button adds a note at the top level. */
function Lamp({ machine }: { machine: LightMachine }) {
  const [state] = useMachineReducer(machine, { status: 'off' });
  const [notes, setNotes] = useState<ReadonlyArray<number>>([]);

  return (
    <>
      <button type="button">{`Lamp is ${state.status}`}</button>
      <button type="button" onClick={() => setNotes([...notes, notes.length + 1])}>
        Add a note
      </button>
      {notes.map((note) => (
        <p key={note} role="note">{`Note ${note}`}</p>
      ))}
    </>
  );
}

const VIEWPORT = new DOMRect(0, 0, 800, 600);

function region(name: string): HTMLElement {
  return screen.getByRole('region', { name });
}

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^${name} is`) });
}

/** jsdom has no layout, so the test gives an element its box. */
function place(element: Element, box: DOMRect): void {
  element.getBoundingClientRect = () => box;
}

function layer(): HTMLElement | null {
  return overlay().querySelector('[data-part="pick-layer"]');
}

/**
 * Makes the point under the pointer hit `target`, as the browser does: the host of the overlay first, then the target and
 * its ancestors. jsdom has no elementsFromPoint.
 */
function pointAt(target: Element): HTMLElement {
  const stack: Array<Element> = [document.querySelector('[data-glimse-root]') ?? document.body];

  for (let element: Element | null = target; element; element = element.parentElement) {
    stack.push(element);
  }

  document.elementsFromPoint = () => stack;
  onTestFinished(() => {
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });
  const found = layer();

  if (!found) {
    throw new Error('The Pick tool is off.');
  }

  place(found, VIEWPORT);

  return found;
}

async function hover(target: Element): Promise<void> {
  fireEvent.pointerMove(pointAt(target), { clientX: 10, clientY: 10 });
  await flush();
}

async function pickAt(target: Element): Promise<void> {
  const found = pointAt(target);
  // In a browser, a press on the layer takes the focus from the overlay, because the layer takes no focus. jsdom moves no focus.
  focused(HTMLElement)?.blur();
  fireEvent.click(found, { clientX: 10, clientY: 10 });
  await flush();
}

/** The frame over the app: the name of the instance, the side of its name, and its box in the layer. */
function frame() {
  const found = overlay().querySelector<HTMLElement>('[data-part="pick-frame"]');

  if (!found) {
    return 'none';
  }

  const { left, top, width, height } = found.style;

  return {
    name: found.querySelector('[data-part="pick-name"]')?.textContent,
    side: found.dataset.side,
    box: [left, top, width, height].join(' '),
  };
}

/** What the overlay shows after a step: the toolbar, the layer, and the machine page. */
function seen() {
  return { ...toolbar(), layer: layer() !== null, machine: shownMachine() };
}

/** jsdom has no layout, so the test gives the root of the overlay the width of a wide window. Then a pick has room for a side panel. */
function widen(): void {
  const root = overlay().querySelector('[data-position]');

  // oxlint-disable-next-line @nkzw/no-instanceof -- jsdom has one window, so the class check is exact.
  if (!(root instanceof HTMLElement)) {
    throw new Error('The overlay has no root.');
  }

  Object.defineProperty(root, 'offsetWidth', { configurable: true, get: () => 1200 });
}

/** Where each panel shows: `beside` and the side of the component, or `toolbar`. jsdom removes a closing panel at once. */
function panels(): Array<string> {
  return [...overlay().querySelectorAll('section[aria-label="Glimse"]')].map((panel) => {
    const beside = panel.closest<HTMLElement>('[data-part="beside"]');

    return beside ? `beside ${beside.dataset.side}` : 'toolbar';
  });
}

/** What the overlay shows after a step, with the place of each panel. */
function seenBeside() {
  return { ...seen(), panels: panels() };
}

/** The name of the overlay element with focus, or its role when it has no name. */
function focusName(): string {
  const element = focused(HTMLElement);

  return element?.getAttribute('aria-label') ?? element?.getAttribute('role') ?? 'none';
}

/** Clicks an overlay control. In a browser, the press also puts focus on the control. jsdom moves no focus. */
async function pressWithFocus(selector: string): Promise<void> {
  const control = overlay().querySelector<HTMLElement>(selector);

  if (!control) {
    throw new Error(`Nothing in the overlay matches ${selector}.`);
  }

  control.focus();
  fireEvent.click(control);
  await flush();
}

/** Presses Esc on the Pick tool, where the focus is after a click on it. */
async function escape(): Promise<void> {
  const tool = overlay().querySelector('[data-tool="pick"]');

  if (!tool) {
    throw new Error('The toolbar has no Pick tool.');
  }

  fireEvent.keyDown(tool, { key: 'Escape' });
  await flush();
}

test('the Pick tool frames the component of a machine under the pointer, and a click opens the page of that machine while the pick goes on', async () => {
  const light = createLight();
  await mount(<Light machine={light} name="Hall" />);
  place(region('Hall'), new DOMRect(100, 200, 300, 80));

  await pressTool('Pick a machine');
  const picking = seen();
  await hover(button('Hall'));
  const framed = frame();
  await pickAt(button('Hall'));

  expect({
    picking,
    framed,
    picked: seen(),
    tabs: tabs(),
    focus: focused(HTMLElement)?.getAttribute('role'),
  }).toEqual({
    picking: { on: ['Pick a machine'], dots: [], page: 'none', layer: true, machine: 'none' },
    framed: { name: light.id, side: 'above', box: '96px 196px 308px 88px' },
    picked: { on: ['Pick a machine'], dots: [], page: 'machine', layer: true, machine: light.id },
    tabs: { selected: ['States'], shown: ['states'] },
    focus: 'treeitem',
  });
});

test.each([
  {
    adapter: 'reducer',
    app: () => {
      const light = createLight();

      return { id: light.id, app: [<Light key="a" machine={light} name="First" />, <Light key="b" machine={light} name="Second" />] };
    },
  },
  {
    adapter: 'xstate',
    app: () => {
      const door = createDoor();

      return { id: door.id, app: [<Door key="a" machine={door} name="First" />, <Door key="b" machine={door} name="Second" />] };
    },
  },
])('with two instances of one $adapter machine, one pick opens the instance of each component in turn', async ({ app }) => {
  const { id, app: parts } = app();
  await mount(<>{parts}</>);
  await show(id);
  const keys = instanceKeys();
  const picked: Record<string, { framed: ReturnType<typeof frame>; key: string; layer: boolean }> = {};

  await pressTool('Pick a machine');

  for (const name of ['Second', 'First']) {
    place(region(name), new DOMRect(0, name === 'First' ? 100 : 300, 200, 100));
    await hover(button(name));
    const framed = frame();
    await pickAt(button(name));
    picked[name] = { framed, key: shownKey(), layer: layer() !== null };
  }

  expect(picked).toEqual({
    Second: { framed: { name: `${id} 2`, side: 'above', box: '0px 296px 204px 108px' }, key: keys[1], layer: true },
    First: { framed: { name: `${id} 1`, side: 'above', box: '0px 96px 204px 108px' }, key: keys[0], layer: true },
  });
});

const focusedLeaf = () => focused(HTMLElement)?.dataset.leaf ?? 'none';

describe('the end of a pick after a machine', () => {
  test.each([
    {
      end: 'the Pick tool',
      run: () => pressTool('Pick a machine'),
      after: (id: string) => ({ on: ['Machines'], dots: [], page: 'machine', layer: false, machine: id }),
    },
    {
      end: 'a click on no machine',
      run: () => pickAt(screen.getByText('Plain text')),
      after: (id: string) => ({ on: ['Machines'], dots: [], page: 'machine', layer: false, machine: id }),
    },
    { end: 'Esc', run: escape, after: () => ({ on: [], dots: [], page: 'none', layer: false, machine: 'none' }) },
  ])('$end ends the pick the same way from the toolbar alone and from the machine list', async ({ run, after }) => {
    const light = createLight();
    const ended: Record<string, { from: string; after: ReturnType<typeof seen> }> = {};

    // A stored hidden panel opens the toolbar alone. The other start forgets the machine of the pick before it.
    for (const [start, stored] of [
      ['toolbar', { v: 1, open: true, panel: false }],
      ['list', { v: 1, open: true }],
    ] as const) {
      localStorage.setItem('glimse:ui', JSON.stringify(stored));

      const { unmount } = await mount(
        <>
          <p>Plain text</p>
          <Light machine={light} name="Hall" />
        </>,
      );

      const from = toolbar().page;
      await pressTool('Pick a machine');
      await pickAt(button('Hall'));
      await run();
      ended[start] = { from, after: seen() };
      unmount();
    }

    expect(ended).toEqual({
      toolbar: { from: 'none', after: after(light.id) },
      list: { from: 'machines', after: after(light.id) },
    });
  });

  test.each([
    {
      control: 'Machines',
      after: (id: string) => ({ on: ['Machines'], dots: [], page: 'machine', layer: false, machine: id }),
    },
    {
      control: 'Settings',
      after: () => ({ on: ['Settings'], dots: ['Machines'], page: 'settings', layer: false, machine: 'none' }),
    },
  ] as const)('$control ends the pick as it does from the toolbar', async ({ control, after }) => {
    const door = createDoor();
    await mount(<Door machine={door} name="Front" />);
    await preview(door.id, ['open']);
    await pressTool('Machines');

    await pressTool('Pick a machine');
    const picking = seen();
    await pickAt(button('Front'));
    // The panel shows the picked page, so the dot of the preview leaves Machines.
    const picked = seen();
    await pressTool(control);

    expect({ picking, picked, after: seen() }).toEqual({
      picking: { on: ['Pick a machine'], dots: ['Machines'], page: 'none', layer: true, machine: 'none' },
      picked: { on: ['Pick a machine'], dots: [], page: 'machine', layer: true, machine: door.id },
      after: after(door.id),
    });
  });

  test('a second pick moves focus into the tree of the new page', async () => {
    const light = createLight();
    const door = createDoor();
    await mount(
      <>
        <Light machine={light} name="Hall" />
        <Door machine={door} name="Front" />
      </>,
    );

    await pressTool('Pick a machine');
    await pickAt(button('Hall'));
    const first = { machine: shownMachine(), focus: focusedLeaf() };
    await pickAt(button('Front'));

    expect({ first, second: { machine: shownMachine(), focus: focusedLeaf() } }).toEqual({
      first: { machine: light.id, focus: 'off' },
      second: { machine: door.id, focus: 'closed' },
    });
  });
});

const closeButtons = () => overlay().querySelectorAll('[data-part="close"]').length;

describe('with room beside the picked component', () => {
  test.each([
    {
      end: 'the Pick tool',
      run: () => pressTool('Pick a machine'),
      after: (id: string) => ({ on: ['Machines'], dots: [], page: 'machine', layer: false, machine: id, panels: ['beside left'] }),
    },
    {
      end: 'a click on no machine',
      run: () => pickAt(screen.getByText('Plain text')),
      after: (id: string) => ({ on: ['Machines'], dots: [], page: 'machine', layer: false, machine: id, panels: ['beside left'] }),
    },
    {
      end: 'Esc',
      run: escape,
      after: () => ({ on: [], dots: [], page: 'none', layer: false, machine: 'none', panels: [] }),
    },
  ])('$end ends the pick, and only Esc closes the side panel', async ({ run, after }) => {
    const light = createLight();
    await mount(
      <>
        <p>Plain text</p>
        <Light machine={light} name="Hall" />
      </>,
    );
    widen();
    place(region('Hall'), new DOMRect(600, 200, 300, 80));

    await pressTool('Pick a machine');
    await pickAt(button('Hall'));
    const picked = seenBeside();
    await run();

    expect({ picked, after: seenBeside() }).toEqual({
      picked: { on: ['Pick a machine'], dots: [], page: 'machine', layer: true, machine: light.id, panels: ['beside left'] },
      after: after(light.id),
    });
  });

  test.each([
    { pick: 'on', before: async () => {} },
    { pick: 'stopped', before: () => pressTool('Pick a machine') },
  ])('with the pick $pick, the close button of the side panel ends on the toolbar alone and puts focus on Machines', async ({ before }) => {
    const light = createLight();
    await mount(<Light machine={light} name="Hall" />);
    widen();
    place(region('Hall'), new DOMRect(600, 200, 300, 80));

    await pressTool('Pick a machine');
    await pickAt(button('Hall'));
    await before();
    await pressWithFocus('[data-part="beside"] [data-part="close"]');
    const closed = { ...seenBeside(), focus: focusName() };
    await pressTool('Machines');

    expect({ closed, shown: { ...seenBeside(), closeButtons: closeButtons() } }).toEqual({
      closed: { on: [], dots: [], page: 'none', layer: false, machine: 'none', panels: [], focus: 'Machines' },
      // Machines shows the page at the toolbar, which has no close button.
      shown: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: light.id, panels: ['toolbar'], closeButtons: 0 },
    });
  });

  test('the Pick tool on a side panel starts a pick that keeps the panel and the focus, and a pick of another component swaps the panels', async () => {
    const light = createLight();
    const door = createDoor();
    await mount(
      <>
        <Light machine={light} name="Hall" />
        <Door machine={door} name="Front" />
      </>,
    );
    widen();
    place(region('Hall'), new DOMRect(600, 100, 300, 80));
    place(region('Front'), new DOMRect(100, 300, 300, 80));

    await pressTool('Pick a machine');
    await pickAt(button('Hall'));
    await pressTool('Pick a machine');
    await pressWithFocus('[data-tool="pick"]');
    const resumed = { ...seenBeside(), focus: focusName() };
    await pickAt(button('Front'));

    expect({ resumed, swapped: seenBeside() }).toEqual({
      resumed: {
        on: ['Pick a machine'],
        dots: [],
        page: 'machine',
        layer: true,
        machine: light.id,
        panels: ['beside left'],
        focus: 'Pick a machine',
      },
      swapped: { on: ['Pick a machine'], dots: [], page: 'machine', layer: true, machine: door.id, panels: ['beside right'] },
    });
  });

  test('Esc with no pick releases the previews, and the side panel stays', async () => {
    const door = createDoor();
    await mount(<Door machine={door} name="Front" />);
    await preview(door.id, ['open']);
    widen();
    place(region('Front'), new DOMRect(600, 200, 300, 80));

    await pressTool('Pick a machine');
    await pickAt(button('Front'));
    await pressTool('Pick a machine');
    const before = { ...seenBeside(), previews: previewCount() };
    await escape();

    expect({ before, after: { ...seenBeside(), previews: previewCount() } }).toEqual({
      before: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: door.id, panels: ['beside left'], previews: '1' },
      after: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: door.id, panels: ['beside left'], previews: '' },
    });
  });
});

describe('the end of a pick with no machine', () => {
  test('a second click on the tool ends the pick on the panel and its page, or on the toolbar alone', async () => {
    const light = createLight();
    await mount(<Light machine={light} name="Hall" />);
    await show(light.id);

    await pressTool('Pick a machine');
    await pressTool('Pick a machine');
    const fromPanel = seen();
    await pressTool('Machines');
    await pressTool('Pick a machine');
    await pressTool('Pick a machine');

    expect({ fromPanel, fromToolbar: seen() }).toEqual({
      fromPanel: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: light.id },
      fromToolbar: { on: [], dots: [], page: 'none', layer: false, machine: 'none' },
    });
  });

  test('a click on an element that no machine drives ends the pick', async () => {
    const light = createLight();
    await mount(
      <>
        <p>Plain text</p>
        <Light machine={light} name="Hall" />
      </>,
    );
    await show(light.id);

    await pressTool('Pick a machine');
    await hover(screen.getByText('Plain text'));
    const framed = frame();
    await pickAt(screen.getByText('Plain text'));

    expect({ framed, after: seen() }).toEqual({
      framed: 'none',
      after: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: light.id },
    });
  });

  test('Esc ends the pick first, and only a second Esc releases the previews', async () => {
    const door = createDoor();
    await mount(<Door machine={door} name="Front" />);
    await preview(door.id, ['open']);

    await pressTool('Pick a machine');
    await escape();
    const first = { ...seen(), previews: previewCount() };
    await escape();

    expect({ first, second: { ...seen(), previews: previewCount() } }).toEqual({
      first: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: door.id, previews: '1' },
      second: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: door.id, previews: '' },
    });
  });

  test('a pick is not stored, so a remount shows the shell that the pick started from', async () => {
    const light = createLight();
    const app = page(<Light machine={light} name="Hall" />);
    const { unmount } = render(app);
    await flush();
    await pressTool('Machines');
    const stored = localStorage.getItem('glimse:ui');

    await pressTool('Pick a machine');
    unmount();
    render(app);
    await flush();

    expect({ seen: seen(), stored: localStorage.getItem('glimse:ui') }).toEqual({
      seen: { on: [], dots: [], page: 'none', layer: false, machine: 'none' },
      stored,
    });
  });
});

// React keeps one of the two copies of a fiber on a DOM node, and each render changes which copy is current.
// So the test adds its last note after an odd and after an even number of renders.
test.each([1, 2])('the frame covers each element of a fragment, also the last of %i that later renders added', async (notes) => {
  const light = createLight();
  // Deeper than the overlay, as in an app. A render of the overlay copies only the fibers next to its own path.
  await mount(
    <main>
      <Lamp machine={light} />
    </main>,
  );
  place(button('Lamp'), new DOMRect(100, 100, 120, 40));

  for (let note = 1; note <= notes; note++) {
    fireEvent.click(screen.getByRole('button', { name: 'Add a note' }));
    place(screen.getByText(`Note ${note}`), new DOMRect(100, 100 + note * 50, 300, 40));
  }

  await pressTool('Pick a machine');
  await hover(button('Lamp'));

  expect(frame()).toEqual({ name: light.id, side: 'above', box: `96px 96px 308px ${notes * 50 + 48}px` });
});

describe('with the keyboard', () => {
  test('↓ and ↑ frame each component with a machine in the order of the page and wrap around, a status names it, and Enter opens its machine', async () => {
    const hall = createLight();
    const front = createDoor();
    await mount(
      <>
        <Light machine={hall} name="Hall" />
        <Door machine={front} name="Front" />
      </>,
    );
    place(region('Hall'), new DOMRect(100, 100, 300, 80));
    place(region('Front'), new DOMRect(100, 300, 300, 80));

    await pressTool('Pick a machine');
    const found = layer();
    const tool = overlay().querySelector('[data-tool="pick"]');

    if (!found || !tool) {
      throw new Error('The Pick tool is off.');
    }

    place(found, VIEWPORT);
    const status = () => found.querySelector('[role="status"]')?.textContent;
    const steps = [{ key: 'start', frame: frame(), status: status() }];

    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']) {
      fireEvent.keyDown(tool, { key });
      await flush();
      steps.push({ key, frame: frame(), status: status() });
    }

    fireEvent.keyDown(tool, { key: 'Enter' });
    await flush();

    const hallFrame = { name: hall.id, side: 'above', box: '96px 96px 308px 88px' };
    const frontFrame = { name: front.id, side: 'above', box: '96px 296px 308px 88px' };
    expect({ steps, picked: seen() }).toEqual({
      steps: [
        {
          key: 'start',
          frame: 'none',
          status: 'Press the down or up arrow to frame each component with a machine, and Enter to open its machine.',
        },
        { key: 'ArrowDown', frame: hallFrame, status: `${hall.id}, 1 of 2` },
        { key: 'ArrowDown', frame: frontFrame, status: `${front.id}, 2 of 2` },
        { key: 'ArrowDown', frame: hallFrame, status: `${hall.id}, 1 of 2` },
        { key: 'ArrowUp', frame: frontFrame, status: `${front.id}, 2 of 2` },
      ],
      picked: { on: ['Pick a machine'], dots: [], page: 'machine', layer: true, machine: front.id },
    });
  });

  test('a text field of the page and the panel keep their arrows', async () => {
    const hall = createLight();
    const front = createDoor();
    await mount(
      <>
        <Light machine={hall} name="Hall" />
        <Door machine={front} name="Front" />
        <input aria-label="Search" />
      </>,
    );
    place(region('Hall'), new DOMRect(100, 100, 300, 80));
    place(region('Front'), new DOMRect(100, 300, 300, 80));

    await pressTool('Pick a machine');
    const found = layer();
    const tool = overlay().querySelector('[data-tool="pick"]');

    if (!found || !tool) {
      throw new Error('The Pick tool is off.');
    }

    place(found, VIEWPORT);
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'ArrowDown' });
    await flush();
    const inField = frame();

    fireEvent.keyDown(tool, { key: 'ArrowDown' });
    await flush();
    fireEvent.keyDown(tool, { key: 'Enter' });
    await flush();
    const state = overlay().querySelector('[role="treeitem"]');

    if (!state) {
      throw new Error('The machine page shows no state.');
    }

    fireEvent.keyDown(state, { key: 'ArrowDown' });
    await flush();

    expect({ inField, inPanel: frame(), machine: shownMachine() }).toEqual({
      inField: 'none',
      inPanel: { name: hall.id, side: 'above', box: '96px 96px 308px 88px' },
      machine: hall.id,
    });
  });
});

describe('the nearest owner', () => {
  test('the machine of a child component wins over the machine of its parent', async () => {
    const light = createLight();
    const door = createDoor();
    await mount(
      <Light machine={light} name="House">
        <Door machine={door} name="Front" />
      </Light>,
    );
    place(region('House'), new DOMRect(0, 0, 800, 600));
    place(region('Front'), new DOMRect(50, 100, 100, 50));
    const framed: Record<string, ReturnType<typeof frame>> = {};

    await pressTool('Pick a machine');

    for (const name of ['Front', 'House']) {
      await hover(button(name));
      framed[name] = frame();
    }

    await pickAt(button('Front'));

    expect({ framed, machine: shownMachine() }).toEqual({
      framed: {
        Front: { name: door.id, side: 'above', box: '46px 96px 108px 58px' },
        House: { name: light.id, side: 'inside', box: '0px 0px 800px 600px' },
      },
      machine: door.id,
    });
  });

  test.each([
    { adapter: 'reducer', Child: ({ name }: { name: string }) => <Light machine={createLight()} name={name} disabled /> },
    { adapter: 'xstate', Child: ({ name }: { name: string }) => <Door machine={createDoor()} name={name} disabled /> },
  ])('a $adapter hook with debug.disabled is not found, so its parent owns the element', async ({ Child }) => {
    const light = createLight();
    await mount(
      <Light machine={light} name="House">
        <Child name="Hidden" />
      </Light>,
    );
    place(region('House'), new DOMRect(0, 100, 400, 300));
    place(region('Hidden'), new DOMRect(50, 200, 100, 50));

    await pressTool('Pick a machine');
    await hover(button('Hidden'));

    expect(frame()).toEqual({ name: light.id, side: 'above', box: '0px 96px 404px 308px' });
  });
});

test('in an overlay drawn at half its size, the frame has the layout box that covers the component', async () => {
  const light = createLight();
  await mount(<Light machine={light} name="Hall" />);
  place(region('Hall'), new DOMRect(100, 200, 300, 80));
  await pressTool('Pick a machine');
  const found = pointAt(button('Hall'));
  Object.defineProperty(found, 'offsetWidth', { configurable: true, get: () => VIEWPORT.width * 2 });
  fireEvent.pointerMove(found, { clientX: 10, clientY: 10 });
  await flush();

  expect(frame()).toEqual({ name: light.id, side: 'above', box: '196px 396px 608px 168px' });
});

test('the frame follows its component when the page scrolls, and its name goes below it at the top of the window', async () => {
  const light = createLight();
  await mount(<Light machine={light} name="Hall" />);
  place(region('Hall'), new DOMRect(100, 200, 300, 80));
  await pressTool('Pick a machine');
  await hover(button('Hall'));

  place(region('Hall'), new DOMRect(100, -20, 300, 80));
  fireEvent.scroll(window);
  await flush();

  expect(frame()).toEqual({ name: light.id, side: 'below', box: '96px 0px 308px 64px' });
});
