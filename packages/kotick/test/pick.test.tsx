import { fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { defineReducerMachine, useMachineReducer, type ReducerMachine } from 'kotick/reducer';
import { useMachine } from 'kotick/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createMachine, type AnyStateMachine } from 'xstate';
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
  const [notes, setNotes] = useState<readonly number[]>([]);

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
  const stack: Element[] = [document.querySelector('[data-kotick-root]') ?? document.body];

  for (let element: Element | null = target; element; element = element.parentElement) stack.push(element);
  document.elementsFromPoint = () => stack;
  onTestFinished(() => {
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });
  const found = layer();

  if (!found) throw new Error('The Pick tool is off.');
  place(found, VIEWPORT);

  return found;
}

async function hover(target: Element): Promise<void> {
  fireEvent.pointerMove(pointAt(target), { clientX: 10, clientY: 10 });
  await flush();
}

async function pickAt(target: Element): Promise<void> {
  fireEvent.click(pointAt(target), { clientX: 10, clientY: 10 });
  await flush();
}

/** The frame over the app: the name of the instance, the side of its name, and its box in the layer. */
function frame() {
  const found = overlay().querySelector<HTMLElement>('[data-part="pick-frame"]');

  if (!found) return 'none';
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

/** Presses Esc on the Pick tool, where the focus is after a click on it. */
async function escape(): Promise<void> {
  const tool = overlay().querySelector('[data-tool="pick"]');

  if (!tool) throw new Error('The toolbar has no Pick tool.');
  fireEvent.keyDown(tool, { key: 'Escape' });
  await flush();
}

test('the Pick tool frames the component of a machine under the pointer, and a click opens the page of that machine', async () => {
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
    framed: { name: light.id, side: 'above', box: '100px 200px 300px 80px' },
    picked: { on: ['Machines'], dots: [], page: 'machine', layer: false, machine: light.id },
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
])('with two instances of one $adapter machine, each component opens its own instance', async ({ app }) => {
  const { id, app: parts } = app();
  await mount(<>{parts}</>);
  await show(id);
  const keys = instanceKeys();
  const picked: Record<string, { framed: ReturnType<typeof frame>; key: string }> = {};

  for (const name of ['Second', 'First']) {
    place(region(name), new DOMRect(0, name === 'First' ? 100 : 300, 200, 100));
    await pressTool('Pick a machine');
    await hover(button(name));
    const framed = frame();
    await pickAt(button(name));
    picked[name] = { framed, key: shownKey() };
  }

  expect(picked).toEqual({
    Second: { framed: { name: `${id} 2`, side: 'above', box: '0px 300px 200px 100px' }, key: keys[1] },
    First: { framed: { name: `${id} 1`, side: 'above', box: '0px 100px 200px 100px' }, key: keys[0] },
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
    const stored = localStorage.getItem('kotick:ui');

    await pressTool('Pick a machine');
    unmount();
    render(app);
    await flush();

    expect({ seen: seen(), stored: localStorage.getItem('kotick:ui') }).toEqual({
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

  expect(frame()).toEqual({ name: light.id, side: 'above', box: `100px 100px 300px ${notes * 50 + 40}px` });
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
        Front: { name: door.id, side: 'above', box: '50px 100px 100px 50px' },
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

    expect(frame()).toEqual({ name: light.id, side: 'above', box: '0px 100px 400px 300px' });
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

  expect(frame()).toEqual({ name: light.id, side: 'above', box: '200px 400px 600px 160px' });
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

  expect(frame()).toEqual({ name: light.id, side: 'below', box: '100px 0px 300px 60px' });
});
