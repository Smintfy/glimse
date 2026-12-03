// @vitest-environment-options {"userAgent":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"}

import { fireEvent, render } from '@testing-library/react';
import { Glimse } from 'glimse';
import { useMachine } from 'glimse/xstate';
import { describe, expect, test } from 'vitest';
import { createMachine } from 'xstate';
import type { AnyStateMachine } from 'xstate';
import { mount } from './support/app';
import { flush, focused, freshId, isOpen, overlay, pressTool, show, tooltip } from './support/panel';

async function press(init: KeyboardEventInit, target: Window | Element = window) {
  fireEvent.keyDown(target, init);
  await flush();
}

function control(selector: string): HTMLElement {
  const found = overlay().querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`Nothing in the overlay matches ${selector}.`);
  }

  return found;
}

function Run({ machine }: { machine: AnyStateMachine }) {
  useMachine(machine);

  return null;
}

/** Each row of the shortcuts page of the settings: the place where a group of shortcuts works, or a shortcut as its action and its keys. */
async function settingsShortcuts(): Promise<Array<string>> {
  await pressTool('Settings');
  const row = overlay().querySelector<HTMLElement>('[data-part="shortcuts"]');

  if (!row) {
    throw new Error('The settings page has no Keyboard shortcuts row.');
  }

  fireEvent.click(row);
  await flush();

  return [...overlay().querySelectorAll<HTMLElement>('ul[aria-label="Shortcuts"] > li')].map((row) =>
    row.dataset.part === 'group'
      ? `In: ${row.textContent}`
      : `${row.querySelector('span')?.textContent}: ${[...row.querySelectorAll('kbd')].map((key) => key.textContent).join(' ')}`,
  );
}

test('the tooltips and Settings write the shortcuts as macOS does', async () => {
  render(<Glimse defaultOpen />);
  await flush();

  expect({ corner: tooltip('corner'), settings: await settingsShortcuts() }).toEqual({
    corner: 'Close ⌥S',
    settings: [
      'In: Anywhere',
      'Open or close the toolbar: ⌥S',
      'In: Machine list',
      'Previous or next row: ↑ ↓',
      'First or last row: ⌘↑ ⌘↓',
      'In: Machine page',
      'Previous or next state: ↑ ↓',
      'First or last state: ⌘↑ ⌘↓',
      'Preview, release, collapse or expand the state: Enter',
      'Collapse or expand the state: ← →',
      'Previous or next machine: [ ]',
      'In: During a pick, outside the panel',
      'Previous or next component: ↑ ↓',
      'Open the machine of the frame: Enter',
      'In: Toolbar and panel',
      'Close the tooltip, or release all previews: Esc',
    ],
  });
});

describe('the shortcut prop', () => {
  test.each([
    ['ctrl+shift+d', '⌃⇧D', { key: 'd', code: 'KeyD', ctrlKey: true, shiftKey: true }],
    ['mod+k', '⌘K', { key: 'k', code: 'KeyK', metaKey: true }],
    ['shift+cmd+option+esc', '⌥⇧⌘Esc', { key: 'Escape', code: 'Escape', metaKey: true, altKey: true, shiftKey: true }],
  ])('%s shows as %s and toggles the panel', async (shortcut, label, init) => {
    render(<Glimse shortcut={shortcut} />);
    await flush();
    await press(init);

    expect({ open: isOpen(), corner: tooltip('corner') }).toEqual({ open: true, corner: `Close ${label}` });
  });
});

const focusedRow = () => focused(HTMLElement)?.dataset.machine ?? 'none';

const focusedLeaf = () => focused(HTMLElement)?.dataset.leaf ?? 'none';

test('⌘↑ and ⌘↓ go to the first and last row of the machine list, and to the first and last state of a machine', async () => {
  const machine = createMachine({
    id: freshId('checkout'),
    initial: 'editing',
    states: { editing: {}, processing: {}, success: {} },
  });

  const toggle = createMachine({ id: freshId('toggle'), initial: 'off', states: { off: {}, on: {} } });
  await mount(
    <>
      <Run machine={machine} />
      <Run machine={toggle} />
    </>,
  );
  control('[data-row]').focus();

  const seen: Array<string> = [];

  for (const key of ['ArrowDown', 'ArrowUp']) {
    await press({ key, metaKey: true }, focused(HTMLElement) ?? window);
    seen.push(`list ⌘${key}: ${focusedRow()}`);
  }

  await show(machine.id);
  control('[role="treeitem"][tabindex="0"]').focus();

  for (const key of ['ArrowDown', 'ArrowUp']) {
    await press({ key, metaKey: true }, focused(HTMLElement) ?? window);
    seen.push(`page ⌘${key}: ${focusedLeaf()}`);
  }

  expect(seen).toEqual([
    `list ⌘ArrowDown: ${toggle.id}`,
    `list ⌘ArrowUp: ${machine.id}`,
    'page ⌘ArrowDown: success',
    'page ⌘ArrowUp: editing',
  ]);
});
