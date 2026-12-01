'use client';

import type { Candidate } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { BenchOverlay } from './overlay';
import { BenchParts } from './parts';

export const bench: Candidate = {
  entry: lineupEntry('bench'),
  pitch:
    'Bench is an instrument for a developer who keeps the panel open on a wide screen. It shows the machines, the states of the selected machine, and its context or its blocked events side by side, in three columns. A click in one column changes the columns to its right, so nothing is behind a page change, and no part moves when a preview starts. All text is in the system mono font on rows of 26px, and one amber accent marks all that a preview adds.',
  changes: [
    'The machines stay in view. A click on a machine changes the two columns to its right, with no page change and no back button.',
    'The tree shows the state that the machine is in with a green dot. A previewed state has an amber row, a target, and a mark on the left edge of its column.',
    'A status bar says what the app shows: the live states, or the previewed state and the source of its context. During a preview it turns amber and holds the release action.',
    'The marks are the words rec and fix, and the source in use is amber. A closed group names the leaf that it holds.',
    'Each column has a fixed size and scrolls on its own. A preview changes the context, and no row moves.',
    'The copy actions are two words in the row of the context. Each control has a tooltip, with its shortcut where it has one.',
    'In a window under 760px, one column shows at a time, and four segments select it.',
  ],
  costs: [
    'The panel is 720px by 440px. It covers a quarter of a 1440px window, and in the live demo it lies over a part of the demo app.',
    'The text is 12px mono on rows of 26px. That is under the 13px and the 28px that the other candidates keep.',
    'The machines column is 176px wide, so a long machine name is cut. A tooltip shows the full name.',
    'A machine with more than 13 states scrolls in its column. The column scrolls to the previewed state when a machine opens.',
    'Amber is also the color of the icon of a warning. The box of a warning is neutral, so that it does not look like a preview.',
    'A build needs two layouts. It also needs tooltips that a measurement places, because a column that scrolls cuts a tooltip of its own rows.',
  ],
  stageWidth: 780,
  Overlay: BenchOverlay,
  Parts: BenchParts,
  spec: {
    colors: [
      { name: 'Panel', value: '#0e0e10', use: 'The background of the three columns' },
      { name: 'Bar', value: '#151518', use: 'The top bar, the status bar and the launcher' },
      { name: 'Well', value: '#17171a', use: 'A note, the instance picker, a link to a child' },
      { name: 'Raised', value: '#232327', use: 'Tooltips' },
      { name: 'Edge', value: 'rgb(255 255 255 / 0.14)', use: 'The rim of the panel and of the launcher' },
      { name: 'Line', value: 'rgb(255 255 255 / 0.08)', use: 'The lines between the columns, under the titles, and the tree guides' },
      { name: 'Hover', value: 'rgb(255 255 255 / 0.05)', use: 'A row under the pointer. A pressed row is 0.1' },
      { name: 'Selected', value: 'rgb(255 255 255 / 0.07)', use: 'The row of the selected machine, and a button under the pointer' },
      { name: 'Text 1', value: '#e8e8ea', use: 'Machine names, state names, event types, the selected tab, the focus ring' },
      { name: 'Text 2', value: '#a0a0a6', use: 'Group names, context keys, button labels, notes. Text 3 turns to it on a row that has a fill' },
      { name: 'Text 3', value: '#7d7d85', use: 'Column titles, counts, marks, times, hints. 4.7 to 1 on the panel' },
      { name: 'Text 3, raised', value: '#86868e', use: 'Text 3 on a bar or a well, where #7d7d85 is under 4.5 to 1' },
      { name: 'Preview', value: '#ffb224', use: 'All that a preview adds: the target, the mark and the text of a row, the selected source, the status bar' },
      { name: 'Preview, soft', value: 'rgb(255 178 36 / 0.14)', use: 'The row of a previewed state. The status bar has the same mix on the bar color' },
      { name: 'Preview, ink', value: '#1a1200', use: 'Text on a solid amber fill: the selected source and the count of the launcher' },
      { name: 'Live', value: '#3ddc84', use: 'The dot of the state that the machine is in. No other use' },
      { name: 'Danger', value: '#ff6b62', use: 'The word failed of a copy button' },
      { name: 'String', value: '#b5d99c', use: 'A string in the context' },
      { name: 'Number', value: '#8ebbff', use: 'A number in the context. Not amber, so that amber means only a preview' },
      { name: 'Literal', value: '#c9a4ff', use: 'true, false, null and undefined in the context' },
    ],
    type: [
      { name: 'Text', value: '12px / 18px, 400, system mono', use: 'All the text of the panel. There is no second family' },
      { name: 'Column title', value: '10.5px / 18px, 500, uppercase, 0.06em', use: 'The titles of the columns and the two tabs. No other text is uppercase' },
      { name: 'Small', value: '10.5px / 18px, 400', use: 'The marks rec and fix, counts in a title row, the tag of an instance' },
      { name: 'Strong', value: '12px / 18px, 600', use: 'An event type, the words live and preview of the status bar, the selected source' },
      { name: 'Tooltip', value: '11.5px / 16px', use: 'Tooltips. The shortcut is in text 2' },
      { name: 'Key', value: '11px / 20px', use: 'A keycap in the settings' },
    ],
    form: [
      { name: 'Panel', value: '720px by 440px, radius 10px', use: 'At most the window less 32px in width and less 64px in height. 8px from the launcher' },
      { name: 'Columns', value: '176px, 232px, 310px', use: 'With 1px lines between them. Each has a 28px title row and scrolls on its own' },
      { name: 'Bars', value: '36px top, 26px status', use: 'The status bar is 26px, so its action is a part of the bar and not a button in it' },
      { name: 'Rim', value: '1px edge inside, 1px black at 60% outside', use: 'The edge is on top of the bars, so a control that is 5px from it has a concentric radius of 5px' },
      { name: 'Shadow', value: '0 18px 48px -12px rgb(0 0 0 / 0.65)', use: 'With a second shadow of 0 4px 12px rgb(0 0 0 / 0.4)' },
      { name: 'Radii', value: 'panel 10px, launcher 8px, controls 5px, rows 4px', use: 'A row is 4px from the edge of its column' },
      { name: 'Rows', value: '26px, context rows 20px', use: 'A tree row has a 12px slot for the chevron or the glyph' },
      { name: 'Grid', value: '12px', use: 'A title and a glyph start 12px from the edge of a column. A label starts at 24px, and a level adds 12px' },
      { name: 'Selected mark', value: '2px by 26px', use: 'On the left edge of the column: text 1 for the selected machine, amber for a previewed state' },
      { name: 'Launcher', value: '32px, radius 8px', use: 'During a preview: a 2px amber bar on the edge that faces the panel, and the count at the far corner' },
      { name: 'Small controls', value: '20px high, radius 5px', use: 'A text button and a source. They take the pointer on the full 28px of their row' },
      { name: 'Scrolled column', value: '1px line, white at 10%', use: 'Under the head of a column while its rows are under the head' },
      { name: 'Focus', value: '2px text 1', use: '1px outside a control, and inside a row. Not amber, because amber means a preview' },
      { name: 'Narrow layout', value: '360px wide, under a window of 760px', use: 'One column at a time, with a 28px row of four segments under the top bar' },
    ],
    motion: [
      { name: 'Panel in', value: '140ms cubic-bezier(0.2, 0.8, 0.2, 1)', use: 'Fades and moves 4px, away from the launcher' },
      { name: 'Panel out', value: '100ms cubic-bezier(0.4, 0, 1, 1)', use: 'The same path back. The panel stays in the page for that time' },
      { name: 'Row', value: '60ms ease', use: 'The background and the color of a row or a button' },
      { name: 'Column', value: '100ms ease-out', use: 'The new states and the new detail fade in when the machine or the tab changes' },
      { name: 'Status bar', value: '160ms ease', use: 'The color of the bar when a preview starts or ends' },
      { name: 'Target', value: '120ms, from 60%', use: 'The target of a previewed state. No overshoot' },
      { name: 'Count', value: '140ms', use: 'A count that changes comes up from 2px under its place' },
      { name: 'Event', value: '160ms', use: 'A new blocked event fades in and comes down 3px' },
      { name: 'Chevron', value: '100ms', use: 'Turns a quarter when a group closes' },
      { name: 'Tooltip', value: '100ms, after 450ms', use: 'For 300ms after a tooltip hides, the next one shows at once' },
      { name: 'Reduced motion', value: 'none', use: 'All animations and transitions are off' },
    ],
  },
};

export function BenchSheet() {
  return <Sheet candidate={bench} />;
}
