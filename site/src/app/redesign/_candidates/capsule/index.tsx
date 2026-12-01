'use client';

import type { Candidate } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { CapsuleOverlay } from './overlay';
import { CapsuleParts } from './parts';

export const capsule: Candidate = {
  entry: lineupEntry('capsule'),
  pitch:
    'The launcher and the panel are one element. Closed, it is a pill in a corner of the page that names a machine and the state that the app shows for it, so the state stays in view while the developer uses the app. A click makes the pill grow into the panel, and the pill row stays in its place as the toolbar. A preview has no hue: it is inverted. The previewed row is white on the dark panel, the closed pill turns white, and a preview can be released from the pill without the panel.',
  changes: [
    'The launcher shows the state of a machine while the panel is closed, and the state that it names is the one that changed last. The bubble of today shows only a count of previews.',
    'A preview is white: the row of the tree, the readout of the toolbar, the closed pill. Today it is a gray row and a small count.',
    'The closed pill has a button that releases the preview. Today a release needs the panel.',
    'The tree has a green dot on the state that the machine is in. During a preview, a green ring stays on that state.',
    'The panel has one size, so a click on a state moves nothing. The context and the blocked events are drawers that open under the tree.',
    'The source of the context is on the closed drawer, and it works there. The marks are the words rec and fix, and the mark in use is filled.',
    'The copy actions and Settings are icon buttons with tooltips. Today they are three full rows.',
  ],
  costs: [
    'The pill is about 210px wide and at most 280px, and its width changes with the name of the state. It covers more of the page than a 32px bubble, all the time.',
    'The panel is 540px high also for two machines, so the list page is mostly empty.',
    'The tree shows 11 rows, and 4 rows while a drawer is open. The checkout machine has 15 rows, so its tree scrolls.',
    'The context and the blocked events do not show at the same time.',
    'The pill names one machine and one state. A machine with three regions shows the others as +2, and more than one preview shows as a count.',
    'White is strong. A page with three white parts is loud, and the white pill on a white page has only its rim and shadow.',
    'The build is large: one element with a measured width replaces the bubble and the panel, so the drag, the focus and the tests of the overlay change.',
  ],
  stageWidth: 400,
  launcherStageWidth: 320,
  Overlay: CapsuleOverlay,
  Parts: CapsuleParts,
  spec: {
    colors: [
      { name: 'Surface', value: '#1c1c1f', use: 'The pill and the panel. They are one element, so they have one color' },
      { name: 'Well', value: '#26262a', use: 'The seal (also on the white pill), the context view, chips, keycaps, a neutral note' },
      { name: 'Raised', value: '#303036', use: 'A well under the pointer' },
      { name: 'Tooltip', value: '#34343b', use: 'Tooltips, with a light rim inside and a black ring outside' },
      { name: 'Line', value: 'rgb(255 255 255 / 0.07)', use: 'The lines over the drawers and the toolbar, and the guides of the tree' },
      { name: 'Hover', value: 'rgb(255 255 255 / 0.06)', use: 'A row or a button under the pointer. Pressed is 0.1, selected is 0.14' },
      { name: 'Text 1', value: '#f5f5f7', use: 'Titles, state names, machine names, values of the context' },
      { name: 'Text 2', value: '#a8a8ae', use: 'Labels, group names, the readout, icons, keys of the context' },
      { name: 'Text 3', value: '#85858c', use: 'Hints, the marks, times, the page path. 4.6 to 1 on the surface' },
      { name: 'Text 3 on a well', value: '#96969d', use: 'Punctuation and summaries of the context. 4.9 to 1 on a well' },
      { name: 'Inverted', value: '#f5f5f7', use: 'All that a preview adds: the previewed row, the readout, the closed pill, the count of events' },
      { name: 'Ink', value: '#111113', use: 'Text and icons on inverted parts, and the chip of the mark in use. Second text is 64%' },
      { name: 'Live', value: '#4cd98a', use: 'The dot of the state that the machine is in. No other use' },
      { name: 'Warning', value: '#f5c05e', use: 'The icon of a warning note, and the dot of an undeclared state' },
      { name: 'Danger', value: '#ff8177', use: 'Copy failed' },
    ],
    type: [
      { name: 'Label', value: '13px / 20px, 400 to 600, system sans, -0.1px', use: 'Titles (600), drawer names and buttons (500), shortcuts' },
      { name: 'Identifier', value: '12px / 20px, system mono', use: 'State names, readouts, the context. A machine name is 12.5px, 500 in the list and 600 as a title' },
      { name: 'Small', value: '12px / 18px sans', use: 'Notes, hints, details of an event, tooltips (500)' },
      { name: 'Chip', value: '11px to 11.5px, 500', use: 'Counts, tags, keycaps, the inverted pill of a row, times' },
      { name: 'Mark', value: '10.5px / 16px mono, 500', use: 'rec and fix. Each is 30px wide, so the two are columns' },
      { name: 'Numbers', value: 'tabular-nums', use: 'Counts and times, so that they do not shift' },
    ],
    form: [
      { name: 'Pill', value: '40px high, 280px at most, radius 20px', use: 'Its width is the width of its content, measured, so that it can transition' },
      { name: 'Panel', value: '348px by 540px, radius 22px', use: 'In a small window: the window minus 16px at each side' },
      { name: 'Rim', value: 'inset 1px white 9%, inset top 1px white 6%, 1px black 40%', use: 'Light inside and dark outside, so the edge holds on a black page and on a white page' },
      { name: 'Shadow', value: '0 10px 30px -6px rgb(0 0 0 / 0.5), 0 2px 8px rgb(0 0 0 / 0.3)', use: 'The same for the pill and the panel' },
      { name: 'Toolbar', value: '48px, controls 28px round, 8px from the sides', use: 'The pill row. It is at the bottom, or at the top in a top corner' },
      { name: 'Rows', value: '32px tree and events, 40px machines and drawers, 44px title', use: 'Rows are 8px inside the panel. Radius 10px, and 12px for a machine row' },
      { name: 'Grid', value: '8px, 20px, 44px', use: 'The edge of rows and buttons, the edge of text, and the edge of names after an icon. The right side mirrors it' },
      { name: 'Radii', value: '22 panel, 14 wells and round controls, 10 to 12 rows, 7 keycaps', use: 'A well at 8px inside the panel is concentric with it: 22 minus 8' },
      { name: 'Open drawer', value: '56% of the page', use: 'The tree keeps the rest. It scrolls to keep the previewed state in view' },
      { name: 'Scroll areas', value: 'no scrollbar of the system, a 4px thumb', use: 'The thumb is in the 8px at the right of the rows. A row is as wide on a system with wide scrollbars as on one with none' },
      { name: 'Targets', value: '28px or more', use: 'Buttons, segments, chips and rows. A line of the context is 20px, so that the open drawer shows ten of them' },
      { name: 'Focus', value: '2px text 1, 2px offset', use: 'Inside the row for rows. Ink, 4px inside, on an inverted row. The pill adds 2px of black at 50%, for a white page' },
    ],
    motion: [
      { name: 'Grow', value: '320ms cubic-bezier(0.19, 1, 0.22, 1)', use: 'Width, height and radius of the capsule, the height of the pill row. A white pill is dark at once, so no large white box shows' },
      { name: 'Page in', value: '260ms cubic-bezier(0.2, 0.8, 0.2, 1), after 120ms', use: 'The page fades in, rises 4px, and a 2px blur clears. It has the size of the open panel at all times, so nothing reflows' },
      { name: 'Shrink', value: '180ms cubic-bezier(0.4, 0, 0.2, 1)', use: 'The page fades out in 90ms while the capsule gets small. During a preview the pill turns white in the last 70ms' },
      { name: 'Readout', value: '180ms', use: 'The old key goes up 7px and fades, the new key comes from below' },
      { name: 'Preview', value: '160ms', use: 'The white of a previewed row grows in from 96%' },
      { name: 'Drawer', value: '240ms cubic-bezier(0.2, 0.8, 0.2, 1)', use: 'Height. The chevron turns in 200ms' },
      { name: 'Page change', value: '180ms', use: 'The new page slides 8px: from the right on the way in, from the left on the way back' },
      { name: 'Hover', value: '80ms ease', use: 'Background and color of rows and buttons' },
      { name: 'Count', value: '220ms cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'The count of blocked events and the check of a copy pop in. A new event row drops in 200ms' },
      { name: 'Tooltip', value: '100ms, after 450ms', use: 'For 500ms after one hides, the next one shows at once and with no fade. A key or a click hides it' },
      { name: 'Reduced motion', value: 'none', use: 'All animations and transitions are off' },
    ],
  },
};

export function CapsuleSheet() {
  return <Sheet candidate={capsule} />;
}
