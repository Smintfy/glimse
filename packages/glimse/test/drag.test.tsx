import { fireEvent, render } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import { Glimse } from 'glimse';
import { describe, expect, onTestFinished, test } from 'vitest';
import { barAt, cancelPress, corner, cornerCenter, dock, drag, layout, move, press, release, SLOW, stroke } from './support/drag';
import { cornerButton, flush, isOpen, toolbar } from './support/panel';
import { stored } from './support/settings';

const START = cornerCenter();
const FRAME = { x: 100, y: 50, width: 400, height: 300 };

function seen() {
  return { corner: corner(), dock: dock(), box: barAt(), open: isOpen(), stored: stored() };
}

/** Past an edge, the place of the toolbar is no whole number. */
function rounded({ x, y }: { x: number; y: number }) {
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

async function clickTile(): Promise<void> {
  fireEvent.click(cornerButton());
  await flush();
}

test('a drag moves the tile to the corner near its release, and the toolbar opens there after a reload', async () => {
  const { unmount } = render(<Glimse />);
  await flush();

  const during = await drag(stroke(START, { x: 60, y: 60 }, SLOW));
  const after = seen();
  unmount();
  render(<Glimse />);
  await flush();
  await clickTile();

  expect({ during, after, reloaded: seen() }).toEqual({
    during: { box: { x: 40, y: 40 }, captured: true },
    after: {
      corner: 'top-left',
      box: { x: 16, y: 16 },
      open: false,
      stored: { v: 1, position: 'top-left', positionDefault: 'bottom-right' },
    },
    reloaded: {
      corner: 'top-left',
      box: { x: 16, y: 16 },
      open: true,
      stored: { v: 1, position: 'top-left', positionDefault: 'bottom-right', open: true },
    },
  });
});

describe('the center of an edge', () => {
  test.each([
    { edge: 'bottom', to: { x: 420, y: 560 }, expected: { corner: 'bottom-center', box: { x: 380, y: 544 } } },
    { edge: 'left', to: { x: 60, y: 320 }, expected: { corner: 'center-left', box: { x: 16, y: 280 } } },
    { edge: 'top', to: { x: 430, y: 60 }, expected: { corner: 'top-center', box: { x: 380, y: 16 } } },
    { edge: 'right', to: { x: 764, y: 330 }, expected: { corner: 'center-right', box: { x: 744, y: 280 } } },
  ])('a release near the center of the $edge edge snaps there, and stays there after a reload', async ({ to, expected }) => {
    const { unmount } = render(<Glimse />);
    await flush();
    await drag(stroke(START, to, SLOW));
    const after = { corner: corner(), box: barAt(), stored: stored() };
    unmount();
    render(<Glimse />);
    await flush();

    expect({ after, reloaded: corner() }).toEqual({
      after: { ...expected, stored: { v: 1, position: expected.corner, positionDefault: 'bottom-right' } },
      reloaded: expected.corner,
    });
  });

  test.each([
    { from: 'top-center', open: false, start: { x: 400, y: 36 }, to: { x: 460, y: 66 }, during: { x: 440, y: 46 }, box: { x: 380, y: 16 } },
    { from: 'center-left', open: false, start: { x: 36, y: 300 }, to: { x: 96, y: 330 }, during: { x: 76, y: 310 }, box: { x: 16, y: 280 } },
    {
      from: 'bottom-center',
      open: true,
      start: { x: 469.5, y: 564 },
      to: { x: 529.5, y: 534 },
      during: { x: 370.5, y: 514 },
      box: { x: 310.5, y: 544 },
    },
    {
      from: 'center-left',
      open: true,
      start: { x: 36, y: 369.5 },
      to: { x: 96, y: 339.5 },
      during: { x: 76, y: 180.5 },
      box: { x: 16, y: 210.5 },
    },
  ])('a drag that starts at $from, open: $open, keeps the toolbar under the pointer, and goes back there', async ({ from, open, start, to, during, box }) => {
    const settings = { v: 1, position: from, positionDefault: 'bottom-right', ...(open && { open: true }) };
    localStorage.setItem('glimse:ui', JSON.stringify(settings));
    render(<Glimse />);
    await flush();
    const moved = await drag(stroke(start, to, SLOW));

    expect({ during: moved.box, ...seen() }).toEqual({ during, corner: from, box, open, stored: settings });
  });
});

describe('the vertical toolbar at the center of a side', () => {
  test.each([
    {
      move: 'from the bottom right corner to the left side',
      from: 'bottom-right',
      start: { x: 764, y: 564 },
      to: { x: 180, y: 330 },
      expected: { corner: 'center-left', box: { x: 16, y: 210.5 } },
    },
    {
      move: 'from the left side to the bottom left corner',
      from: 'center-left',
      start: { x: 36, y: 369.5 },
      to: { x: 60, y: 560 },
      expected: { corner: 'bottom-left', box: { x: 16, y: 544 } },
    },
  ])('a drag of the open toolbar $move changes its shape there', async ({ from, start, to, expected }) => {
    localStorage.setItem('glimse:ui', JSON.stringify({ v: 1, open: true, position: from, positionDefault: 'bottom-right' }));
    render(<Glimse />);
    await flush();
    await drag(stroke(start, to, SLOW));

    expect(seen()).toEqual({
      ...expected,
      open: true,
      stored: { v: 1, open: true, position: expected.corner, positionDefault: 'bottom-right' },
    });
  });
});

describe('in Free dock', () => {
  const AT_BOTTOM_RIGHT = { v: 1, position: { corner: 'bottom-right', x: 16, y: 16 }, positionDefault: 'bottom-right' };

  test('a release leaves the tile where it was dropped, and the tile is there after a reload', async () => {
    localStorage.setItem('glimse:ui', JSON.stringify(AT_BOTTOM_RIGHT));
    const { unmount } = render(<Glimse />);
    await flush();
    const during = await drag(stroke(START, { x: 300, y: 200 }, SLOW));
    const after = seen();
    unmount();
    render(<Glimse />);
    await flush();

    expect({ during: during.box, after, reloaded: seen() }).toEqual({
      during: { x: 280, y: 180 },
      after: {
        corner: 'top-left',
        dock: 'free',
        box: { x: 280, y: 180 },
        open: false,
        stored: { v: 1, position: { corner: 'top-left', x: 280, y: 180 }, positionDefault: 'bottom-right' },
      },
      reloaded: {
        corner: 'top-left',
        dock: 'free',
        box: { x: 280, y: 180 },
        open: false,
        stored: { v: 1, position: { corner: 'top-left', x: 280, y: 180 }, positionDefault: 'bottom-right' },
      },
    });
  });

  test.each([
    {
      release: 'a fast flick stops where it is dropped',
      to: { x: 300, y: 200 },
      timing: { moves: 4, every: 16, hold: 4 },
      expected: { during: { x: 280, y: 180 }, spot: { corner: 'top-left', x: 280, y: 180 }, box: { x: 280, y: 180 } },
    },
    {
      release: 'a release past the bottom left corner comes back 8px inside the frame',
      to: { x: -100, y: 900 },
      timing: SLOW,
      expected: { during: { x: -26.4, y: 595.2 }, spot: { corner: 'bottom-left', x: 8, y: 8 }, box: { x: 8, y: 552 } },
    },
  ])('$release', async ({ to, timing, expected }) => {
    localStorage.setItem('glimse:ui', JSON.stringify(AT_BOTTOM_RIGHT));
    render(<Glimse />);
    await flush();
    const during = await drag(stroke(START, to, timing));

    expect({ during: rounded(during.box), ...seen() }).toEqual({
      during: expected.during,
      corner: expected.spot.corner,
      dock: 'free',
      box: expected.box,
      open: false,
      stored: { v: 1, position: expected.spot, positionDefault: 'bottom-right' },
    });
  });

  test('Escape during a drag sends the tile back to its spot, and stores no new spot', async () => {
    const settings = { v: 1, position: { corner: 'top-left', x: 280, y: 180 }, positionDefault: 'bottom-right' };
    localStorage.setItem('glimse:ui', JSON.stringify(settings));
    render(<Glimse />);
    await flush();
    press({ x: 300, y: 200, time: 0 });
    move({ x: 500, y: 400, time: 500 });
    fireEvent.keyDown(window, { key: 'Escape' });
    await release({ x: 300, y: 200, time: 1000 });

    expect(seen()).toEqual({ corner: 'top-left', dock: 'free', box: { x: 280, y: 180 }, open: false, stored: settings });
  });
});

describe('a press that moves a little', () => {
  test.each([
    {
      moved: '3px right and 3px down, 4.2px',
      to: { x: 767, y: 567 },
      expected: { corner: 'bottom-right', box: { x: 605, y: 544 }, open: true, stored: { v: 1, open: true } },
    },
    {
      moved: '3px right and 4px down, 5px',
      to: { x: 767, y: 568 },
      expected: { corner: 'bottom-right', box: { x: 744, y: 544 }, open: false, stored: null },
    },
  ])('opens the toolbar below 5px and drags from 5px: $moved', async ({ to, expected }) => {
    render(<Glimse />);
    await flush();
    await drag(stroke(START, to, { moves: 1, every: 100, hold: 100 }));

    expect(seen()).toEqual(expected);
  });

  // A finger moves more than a mouse during a tap, and the browser still sends the click.
  test.each([
    {
      moved: '9px right and 12px down, 15px',
      to: { x: 773, y: 576 },
      expected: { corner: 'bottom-right', box: { x: 605, y: 544 }, open: true, stored: { v: 1, open: true } },
    },
    {
      moved: '16px down',
      to: { x: 764, y: 580 },
      expected: { corner: 'bottom-right', box: { x: 744, y: 544 }, open: false, stored: null },
    },
  ])('a finger opens the toolbar below 16px and drags from 16px: $moved', async ({ to, expected }) => {
    render(<Glimse />);
    await flush();
    await drag(stroke(START, to, { moves: 1, every: 100, hold: 100 }).map((step) => ({ ...step, pointerType: 'touch' as const })));

    expect(seen()).toEqual(expected);
  });
});

describe('the speed at the release', () => {
  test.each([
    {
      speed: 'a fast flick goes on to the corner it points at',
      timing: { moves: 4, every: 16, hold: 4 },
      expected: {
        corner: 'top-right',
        box: { x: 744, y: 16 },
        open: false,
        stored: { v: 1, position: 'top-right', positionDefault: 'bottom-right' },
      },
    },
    {
      speed: 'a fast flick with a move every 8ms, as on a 120Hz screen, goes on to the corner it points at',
      timing: { moves: 8, every: 8, hold: 4 },
      expected: {
        corner: 'top-right',
        box: { x: 744, y: 16 },
        open: false,
        stored: { v: 1, position: 'top-right', positionDefault: 'bottom-right' },
      },
    },
    {
      speed: 'a slow drag goes back to its corner, and stores nothing',
      timing: SLOW,
      expected: { corner: 'bottom-right', box: { x: 744, y: 544 }, open: false, stored: null },
    },
    {
      speed: 'a fast drag that stops 200ms before the release goes back to its corner',
      timing: { moves: 4, every: 16, hold: 200 },
      expected: { corner: 'bottom-right', box: { x: 744, y: 544 }, open: false, stored: null },
    },
  ])('$speed', async ({ timing, expected }) => {
    render(<Glimse />);
    await flush();
    const during = await drag(stroke(START, { x: 764, y: 464 }, timing));

    expect({ during: during.box, ...seen() }).toEqual({ during: { x: 744, y: 444 }, ...expected });
  });
});

describe('in a frame smaller than the window, such as a portal target', () => {
  test.each([
    {
      toward: 'the top left',
      to: { x: 0, y: 0 },
      expected: { during: { x: 73.6, y: 29.5 }, corner: 'top-left', box: { x: 116, y: 66 } },
    },
    {
      toward: 'the bottom right',
      to: { x: 1000, y: 1000 },
      expected: { during: { x: 498.1, y: 349.3 }, corner: 'bottom-right', box: { x: 444, y: 294 } },
    },
  ])('a drag past the edge toward $toward takes the tile at most 44px out of the frame, and ends in a corner of it', async ({ to, expected }) => {
    render(<Glimse />);
    await flush();
    layout(FRAME);
    const during = await drag(stroke(cornerCenter(FRAME), to, SLOW));

    expect({ during: rounded(during.box), corner: corner(), box: barAt() }).toEqual(expected);
  });
});

describe('in a container drawn at half its size, such as a scaled docs figure', () => {
  test('the toolbar stays under the pointer during the drag, and ends in the corner near the release', async () => {
    render(<Glimse />);
    await flush();
    layout(undefined, 0.5);
    const during = await drag(stroke(START, { x: 200, y: 150 }, SLOW));

    expect({ during, corner: corner(), box: barAt() }).toEqual({
      during: { box: { x: 180, y: 130 }, captured: true },
      corner: 'top-left',
      box: { x: 16, y: 16 },
    });
  });
});

test('a drag moves the open toolbar too: the panel goes away during the drag, and shows again at the new corner', async () => {
  render(<Glimse defaultOpen />);
  await flush();
  const [first, ...rest] = stroke(START, { x: 60, y: 60 }, SLOW);
  const last = rest.at(-1);

  if (!last) {
    throw new Error('A drag needs a press and a release.');
  }

  press(first);

  for (const step of rest.slice(0, -1)) {
    move(step);
  }

  await flush();
  const during = { box: rounded(barAt()), page: toolbar().page };
  await release(last);

  expect({ during, ...seen(), page: toolbar().page }).toEqual({
    during: { box: { x: -24.3, y: 40 }, page: 'none' },
    corner: 'top-left',
    box: { x: 16, y: 16 },
    open: true,
    stored: { v: 1, position: 'top-left', positionDefault: 'bottom-right' },
    page: 'machines',
  });
});

describe('a cancelled drag', () => {
  test.each([
    {
      cancel: 'Escape',
      end: async () => {
        fireEvent.keyDown(window, { key: 'Escape' });
        await release({ ...START, time: 1000 });
      },
      expected: { open: false, stored: null },
    },
    {
      cancel: 'a pointercancel',
      end: () => cancelPress({ x: 200, y: 150, time: 1000 }),
      expected: { open: false, stored: null },
    },
  ])('$cancel sends the tile back to its corner, and stores no corner', async ({ end, expected }) => {
    render(<Glimse />);
    await flush();
    press({ ...START, time: 0 });
    move({ x: 200, y: 150, time: 500 });
    await end();

    expect(seen()).toEqual({ corner: 'bottom-right', box: { x: 744, y: 544 }, ...expected });
  });

  test('after Escape and a release away from the tile, the next click on the tile opens the toolbar', async () => {
    render(<Glimse />);
    await flush();
    press({ ...START, time: 0 });
    move({ x: 200, y: 150, time: 500 });
    fireEvent.keyDown(window, { key: 'Escape' });
    await release({ x: 200, y: 150, time: 1000 });
    await drag([
      { ...START, time: 2000 },
      { ...START, time: 2100 },
    ]);

    expect(seen()).toEqual({
      corner: 'bottom-right',
      box: { x: 605, y: 544 },
      open: true,
      stored: { v: 1, open: true },
    });
  });
});

describe('the page under the drag', () => {
  test.each([
    { ending: 'the release', end: () => release({ x: 400, y: 300, time: 1000 }) },
    { ending: 'an unmount of the overlay', end: async (view: RenderResult) => view.unmount() },
  ])('gets no text selection and no drag of its links until $ending, and no style', async ({ end }) => {
    const link = document.createElement('a');
    link.href = '/checkout';
    link.textContent = 'Checkout';
    document.body.append(link);
    onTestFinished(() => link.remove());
    const view = render(<Glimse />);
    await flush();

    const allowed = () => ({
      select: link.dispatchEvent(new Event('selectstart', { bubbles: true, cancelable: true })),
      drag: link.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true })),
    });

    press({ ...START, time: 0 });
    move({ x: 400, y: 300, time: 500 });
    const during = allowed();
    await end(view);

    expect({
      during,
      after: allowed(),
      styles: [document.documentElement.getAttribute('style'), document.body.getAttribute('style')],
    }).toEqual({ during: { select: false, drag: false }, after: { select: true, drag: true }, styles: [null, null] });
  });
});
