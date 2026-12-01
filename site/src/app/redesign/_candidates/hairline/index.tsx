'use client';

import type { Candidate } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { HairlineOverlay } from './overlay';
import { HairlineParts } from './parts';

export const hairline: Candidate = {
  entry: lineupEntry('hairline'),
  pitch:
    'The panel keeps its structure: a bubble, a list of machines, and one page for each machine with the states, the context and the blocked events. Each part gets a larger size, a clear order of importance, a border and a shadow that hold on any page, and a transition. A build of this candidate changes classes and a few elements. The tests of the overlay find the parts by data-part, role and text, so they hold where a build keeps those.',
  changes: [
    'The tree shows the state that the machine is in, with a green dot. The panel of today does not show it.',
    'A previewed leaf has a blue target, and the mark of the source that feeds it turns blue.',
    'The header says Preview during a preview, and the bubble gets a blue ring and a blue count.',
    'The two copy actions are in a strip at the bottom, in one row. The path of the page is in the strip of the list.',
    'The context has one height for every state, and its warning takes room from the view. A click on a state moves no row of the tree.',
    'Tooltips name each control and its shortcut. Warnings are boxes with an icon, not yellow text.',
  ],
  costs: [
    'One page still holds three sections, so a machine with many states scrolls.',
    'The panel is as high as its content. A blocked event adds a row, and the panel grows upward until it is 640px high.',
    'The marks stay the letters R and F. They need the tooltip or the docs the first time.',
    'The panel is 320px wide, 40px more than today.',
  ],
  stageWidth: 380,
  Overlay: HairlineOverlay,
  Parts: HairlineParts,
  spec: {
    colors: [
      { name: 'Panel', value: '#0c0c0d', use: 'The background of the panel and of the launcher' },
      { name: 'Strip', value: '#070708', use: 'The footer strip, one step darker than the panel' },
      { name: 'Well', value: '#131315', use: 'The context view, the instance picker, a neutral note' },
      { name: 'Raised', value: '#232326', use: 'Tooltips' },
      { name: 'Edge', value: 'rgb(255 255 255 / 0.13)', use: 'The border of the panel, and the outline of a tag' },
      { name: 'Line', value: 'rgb(255 255 255 / 0.075)', use: 'Dividers and tree guides' },
      { name: 'Hover', value: 'rgb(255 255 255 / 0.055)', use: 'A row or a button under the pointer' },
      { name: 'Text 1', value: '#ededed', use: 'Titles, state names, values' },
      { name: 'Text 2', value: '#a3a3a3', use: 'Section titles, group names, button labels' },
      { name: 'Text 3', value: '#7c7c7c', use: 'Hints, counts, times. 4.7 to 1 on the panel' },
      { name: 'Preview', value: '#6aa5ff', use: 'All that a preview adds: the target, the pill, the ring of the launcher, Release' },
      { name: 'Preview, soft', value: 'rgb(106 165 255 / 0.14)', use: 'The row of a previewed state, the pill' },
      { name: 'Live', value: '#45d483', use: 'The dot of the state that the machine is in. No other use' },
      { name: 'Warning', value: '#f2b84b', use: 'The icon of a warning note' },
      { name: 'Danger', value: '#ff7b72', use: 'Copy failed' },
    ],
    type: [
      { name: 'Text', value: '13px / 20px, 400, system sans', use: 'The base size. Today it is 12px' },
      { name: 'Title', value: '13px / 20px, 600', use: 'The header. A machine id is 12.5px mono' },
      { name: 'Identifier', value: '12px / 20px, system mono', use: 'State names, machine names, the context' },
      { name: 'Label', value: '12px / 16px, 500', use: 'Section titles and buttons' },
      { name: 'Small', value: '11px to 11.5px, 500', use: 'Pills, chips, keys, tooltips, times' },
      { name: 'Numbers', value: 'tabular-nums', use: 'Counts and times, so that they do not shift' },
    ],
    form: [
      { name: 'Panel', value: '320px wide, radius 14px', use: 'As high as its content, at most 640px' },
      { name: 'Border', value: '1px edge, then 1px black at 55%', use: 'Two hairlines, so that the panel has an edge on light and dark pages' },
      { name: 'Shadow', value: '0 16px 40px -12px rgb(0 0 0 / 0.6)', use: 'With a second, tight shadow of 4px 12px' },
      { name: 'Inset', value: '6px', use: 'Rows sit 6px inside the panel, with a 7px or 8px radius, so the corners are concentric' },
      { name: 'Rows', value: '28px tree, 36px machine, 44px header', use: 'Today all rows are 24px or 32px' },
      { name: 'Launcher', value: '36px, radius 11px', use: 'A rounded square, so that it differs from the round Next.js badge' },
      { name: 'Context', value: '204px high', use: 'The view and its warning share this height, so a new context does not move the tree' },
      { name: 'Focus', value: '2px preview blue, 2px offset', use: 'Inside the row for rows, outside for buttons' },
      { name: 'Scrollbar', value: '6px, always reserved', use: 'As wide as the inset of the rows, so a list that starts to scroll moves nothing' },
    ],
    motion: [
      { name: 'Panel in', value: '180ms cubic-bezier(0.2, 0.8, 0.2, 1)', use: 'Fades, rises 6px and grows from 97%, from the corner of the launcher' },
      { name: 'Page', value: '160ms, same curve', use: 'The new page slides 8px: from the right on the way in, from the left on the way back' },
      { name: 'Hover', value: '80ms ease', use: 'Background and color of rows and buttons' },
      { name: 'Chevron', value: '140ms', use: 'Turns a quarter when a group closes' },
      { name: 'Source', value: '200ms', use: 'The thumb slides under the selected source' },
      { name: 'Count', value: '260ms cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'The count of the launcher and the target of a previewed leaf pop in' },
      { name: 'Tooltip', value: '100ms, after 450ms', use: 'Shows after the pointer rests, and hides at once' },
      { name: 'Reduced motion', value: 'none', use: 'All animations and transitions are off' },
    ],
  },
};

export function HairlineSheet() {
  return <Sheet candidate={hairline} />;
}
