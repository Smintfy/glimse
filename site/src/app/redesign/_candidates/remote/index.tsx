'use client';

import type { Candidate } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { RemoteOverlay } from './overlay';
import { RemoteParts } from './parts';

export const remote: Candidate = {
  entry: lineupEntry('remote'),
  pitch:
    'The developer looks at the app, not at a panel. So Remote takes the panel off the page. What stays is a 40px toolbar in the corner: a stepper with Previous, Next and the name of the shown state, a machine picker, and three tools. Each part of the old panel is a popover that opens from its button and closes again. Two buttons, or two keys, go through every state of a machine while the eyes stay on the app.',
  changes: [
    'Previous and Next preview the states one by one, in the order of the tree. The left and right arrow keys do the same.',
    'The toolbar names the shown state at all times: a green dot for the live state, a solid blue button with an eye for a preview.',
    'Release is on the toolbar during a preview, one click from every place. Esc does the same.',
    'Each part is one popover: machines, states, context, blocked events, shortcuts. One is open at a time, and the app stays in view.',
    'The machine list says what the app shows for each machine, and has a check on the machine of the toolbar.',
    'The marks are the words rec and fix in two columns. The one that feeds the preview is blue.',
    'No row moves under the pointer: the context and the event log have a fixed height, and the tree keeps its height when a group closes.',
    'The context view sets the kinds of value apart by tone and style, not by hue. So blue means preview and green means live in every place.',
  ],
  costs: [
    'One popover at a time. The tree and the context of a state are never in view together.',
    'The state button shows the last key of one leaf. A machine with three live regions shows the first one and +2.',
    'The stepper holds one leaf. A step from a preview of two regions releases one of them, and the source goes back to its default.',
    'The toolbar is about 550px wide during a preview. Under 560px it folds into two rows, 76px high, and Release becomes an icon.',
    'Eight icon buttons need their tooltips the first time. The tooltips of the bar are off while a popover is open.',
    'Blue has three values, because no single blue gives 4.5 to 1 as a fill under white text and also as text on graphite.',
    'The largest build of the five: the panel, its pages and its keyboard navigation are replaced, and the tests of the overlay with them.',
  ],
  stageWidth: 600,
  Overlay: RemoteOverlay,
  Parts: RemoteParts,
  spec: {
    colors: [
      { name: 'Bar', value: '#2a2a2d', use: 'The toolbar, the popovers, the closed tile. A mid graphite, so it is an object on a white page and on a black page' },
      { name: 'Well', value: '#202023', use: 'The context view, the strip under the machine list, the track of the source control, a neutral note' },
      { name: 'Raised', value: '#38383c', use: 'The state button, the keycaps, a child chip. #424247 under the pointer' },
      { name: 'Tooltip', value: '#3b3b40', use: 'Tooltips, one step over Raised' },
      { name: 'Hover', value: 'rgb(255 255 255 / 0.07)', use: 'A row or a ghost button under the pointer. 0.12 when pressed' },
      { name: 'Line', value: 'rgb(255 255 255 / 0.08)', use: 'The line under a popover header, tree guides. 0.12 for the dividers of the bar' },
      { name: 'Text 1', value: '#f2f2f3', use: 'Titles, state names, machine names, values. 12.8 to 1 on the bar' },
      { name: 'Text 2', value: '#b6b6bb', use: 'Icons at rest, group names, button labels, keys of the context. 7.1 to 1' },
      { name: 'Text 3', value: '#9a9aa1', use: 'Hints, times, marks, payloads. 5.1 to 1 on the bar. A hovered row lifts them to Text 2, because Text 3 is 4.0 to 1 there' },
      { name: 'Preview, fill', value: '#1f6feb', use: 'The state button during a preview, the tool whose popover is open, counts. White text on it is 4.6 to 1' },
      { name: 'Preview, text', value: '#6eaeff', use: 'Release, the mark in use, the target of a previewed leaf, the focus ring. 6.2 to 1 on the bar' },
      { name: 'Preview, on the page', value: '#2f8cff', use: 'The focus ring of the closed tile, which is on the page. 3.3 to 1 on white, 6 to 1 on black' },
      { name: 'Preview, soft', value: 'rgb(47 140 255 / 0.18)', use: 'The row of a previewed state, Release under the pointer. 0.08 for a filled leaf' },
      { name: 'Live', value: '#4cd98a', use: 'The dot of the state that the machine is in. No other use' },
      { name: 'Warning', value: '#f5c05e', use: 'The icon of a warning note, on rgb(245 192 94 / 0.1) with #ecd9ae text' },
      { name: 'Danger', value: '#ff8177', use: 'Copy failed' },
    ],
    type: [
      { name: 'Text', value: '13px / 20px, 400, system sans', use: 'The base size: shortcuts, Release, placeholders' },
      { name: 'Title', value: '13px / 20px, 600', use: 'The title of a popover. An instance label is 12.5px mono, 600' },
      { name: 'Identifier', value: '12px / 20px, system mono', use: 'State names, machine names, the context, event types. 500 in the state button and for machine rows' },
      { name: 'Label', value: '12.5px / 16px, 500', use: 'Text buttons in a header, notes at 12.5px / 18px, 400' },
      { name: 'Small', value: '11px to 12px, 500', use: 'Counts, chips, keycaps at 11.5px, tooltips at 12px, times at 11.5px' },
      { name: 'Mark', value: '10.5px / 16px mono, 500', use: 'rec and fix, each in its own 20px column. 700 for the one in use' },
      { name: 'Numbers', value: 'tabular-nums', use: 'Counts and times, so that they do not shift' },
    ],
    form: [
      { name: 'Tile', value: '40px, radius 12px', use: 'The closed overlay, 16px from the corner. It is the surface of the bar at its least width' },
      { name: 'Bar', value: '40px high, radius 12px, 4px inset', use: 'About 476px wide for a machine id of 8 letters, 546px with Release. Buttons are 32px with radius 8px, 2px apart' },
      { name: 'State button', value: '148px by 32px', use: 'Between the two arrows. In a window that is narrower than the bar, it gives way first, down to 104px' },
      { name: 'Machine button', value: 'at most 150px', use: 'As wide as the machine id. A longer id is cut with an ellipsis' },
      { name: 'Two rows', value: 'under 560px: 320px by 76px', use: 'The tile, the tools and the machine in the row at the edge. The stepper fills the second row' },
      { name: 'Popover', value: '320px wide, radius 14px, 6px inset', use: 'As high as its content, at most min(560px, 100% - 88px). 8px from the bar. Rows have radius 8px' },
      { name: 'Popover place', value: 'corner edge of the bar, or of the stepper', use: 'Shortcuts, events and context line up with the corner edge of the bar. States and machines line up with the stepper, 162px in' },
      { name: 'Rim', value: 'inset 0 0 0 0.5px rgb(255 255 255 / 0.2), inset 0 1px 0 rgb(255 255 255 / 0.07)', use: 'On the bar and, over the content, on each popover' },
      { name: 'Shadow', value: '0 10px 28px -6px rgb(0 0 0 / 0.45), 0 2px 6px rgb(0 0 0 / 0.28)', use: 'With a ring of 0.5px black at 50% outside' },
      { name: 'Rows', value: '30px tree and events, 36px machine, 40px header', use: 'The context has 20px lines in a well that is 272px high. The event log is 292px high' },
      { name: 'Scroll area', value: '20px fade at an edge', use: 'Only at an edge that hides content. It needs scroll-driven animations, and a browser without them shows no fade' },
      { name: 'Focus', value: '2px #6eaeff', use: '1px outside a button of the bar, 2px inside a row. The ring of the closed tile is #2f8cff, 6px outside the seal' },
    ],
    motion: [
      { name: 'Bar in', value: '280ms cubic-bezier(0.2, 0.9, 0.3, 1)', use: 'The tile grows into the bar. Each part fades in 140ms, from 60ms on and 20ms after the part before it' },
      { name: 'Bar out', value: '180ms cubic-bezier(0.4, 0, 0.2, 1)', use: 'The parts fade in 70ms, with no stagger' },
      { name: 'State label', value: '180ms, same curve as Bar in', use: 'The old label goes up 10px and fades. The new one comes from 10px below' },
      { name: 'Preview', value: '160ms ease', use: 'The fill of the state button. Release slides out of the far end in 240ms, and back in 180ms' },
      { name: 'Popover in', value: '140ms, same curve as Bar in', use: 'Fades and grows from 97%, from the side of its button. It waits 150ms when the bar opens with it' },
      { name: 'Popover out', value: '100ms ease-in', use: 'Fades and goes to 97%' },
      { name: 'Count', value: '240ms cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'The count of blocked events and the count of the tile pop when they change' },
      { name: 'Hover', value: '80ms ease', use: 'Background and color. A press takes a button of the bar to 95% in 120ms' },
      { name: 'Source', value: '200ms', use: 'The thumb moves to the selected source, and takes its width' },
      { name: 'Tooltip', value: '100ms, after 500ms', use: 'It hides at once. For 400ms after that, the next tooltip has no delay, so a pass over the bar reads fast. A press hides it' },
      { name: 'Reduced motion', value: 'none', use: 'All animations and transitions are off' },
    ],
  },
};

export function RemoteSheet() {
  return <Sheet candidate={remote} />;
}
