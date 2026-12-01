'use client';

import type { Candidate, Token } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { SlateOverlay } from './overlay';
import { SlateParts } from './parts';

/** One role with its value in each theme. The table shows a row for each value. */
function pair(name: string, light: string, dark: string, use: string, darkUse = 'The same, on a dark page'): Token[] {
  return [
    { name: `${name}, light`, value: light, use },
    { name: `${name}, dark`, value: dark, use: darkUse },
  ];
}

export const slate: Candidate = {
  entry: lineupEntry('slate'),
  pitch:
    'Slate keeps the bubble and the panel above it. The machine page gets a fixed height and three tabs: States, Context and Events. A status line at the bottom of each tab says in words what the app shows for the instance: the live state, or the previewed state with its source and a Release button. The panel is light on a light page and dark on a dark page. Each sign has a label or a legend, so a person who has not read the docs can read the panel. The colors, the type and the controls follow the interface of Figma.',
  changes: [
    'The machine page is 520px high and stays 520px. A preview, a new context or a blocked event moves no row.',
    'States, Context and Events are tabs. Each tab has the full height, so the context is not a box in a box.',
    'The status line says Live or Preview, names the state and the source of its context, and holds Release. It is in each tab.',
    'The launcher becomes a blue pill that names the previewed state. The list shows the state of each machine, not a count of its states.',
    'The tree shows the live state with a green dot. The previewed state has a blue target and the blue fill of a selected layer in Figma. A row under the pointer says Preview or Release.',
    'A circle and a diamond replace the letters R and F, with a legend at the end of the tree. A warning is a note with an icon.',
    'The look follows Figma: neutral grays, one blue, controls with a radius of 5px in a panel with a radius of 13px, and Inter at 11px. A name that is a label is in Inter. Data is in mono.',
    'The selected tab has a gray fill, and the focus ring is blue. A previewed row has a fill, so a ring and a preview do not look the same.',
    'Tooltips with shortcuts, scroll thumbs that take no space from a row, and transitions for the panel, the tabs, the pill and the status line.',
  ],
  costs: [
    'A tree of more than 11 rows scrolls, also in a tall window. The checkout machine has 15 rows, so its page opens scrolled to the previewed state.',
    'The states and the context are not in view together. The context of a state is one click on a tab away.',
    'A machine with three states leaves most of the 520px empty.',
    'The status line shows the source only when it fits. With a long state name or in a narrow window, it shows the state and Release.',
    'The instance picker is a small chip that shows a number. The full labels are in the menu of the system.',
    'Two themes double the color tokens, and the overlay must read the color scheme of the page. Today it is dark on every page.',
    'The scroll thumbs use scroll-driven CSS animations, the height change uses interpolate-size, and a script slides the fill of the selected tab. A browser without the first two shows the scrollbar of the system and changes the height at once.',
    'The panel is 344px wide, 64px more than today.',
    'The pill has white text on the blue of Figma. That is 3.0 to 1 in light and 3.5 to 1 in dark, and text needs 4.5 to 1. A pill of #0768cf gives 5.4 to 1.',
    'The overlay must ship Inter, or the system font takes its place. The text is 11px, 1px less than today.',
  ],
  stageWidth: 400,
  Overlay: SlateOverlay,
  Parts: SlateParts,
  spec: {
    colors: [
      ...pair('Panel', '#ffffff', '#2c2c2c', 'The panel, the status line and the launcher at rest'),
      ...pair('Well', '#f5f5f5', '#383838', 'Keycaps, the mark of an empty page, a neutral note'),
      ...pair('Line', 'rgb(0 0 0 / 0.1)', 'rgb(255 255 255 / 0.1)', 'Dividers and tree guides. On the panel it is #e6e6e6', 'The same. On the panel it is #414141'),
      ...pair('Edge', 'rgb(0 0 0 / 0.14)', 'rgb(255 255 255 / 0.16)', 'The outline of a tag'),
      ...pair('Hover', 'rgb(0 0 0 / 0.04)', 'rgb(255 255 255 / 0.06)', 'A row or a button under the pointer, and the selected tab. On the panel it is #f5f5f5. Pressed is 10%', 'The same. On the panel it is #393939. Pressed is 11%'),
      ...pair('Text 1', 'rgb(0 0 0 / 0.9)', '#ffffff', 'Titles, the states that the app shows, values'),
      ...pair('Text 2', 'rgb(0 0 0 / 0.68)', 'rgb(255 255 255 / 0.7)', 'The other states, labels, the text of a button. Figma has 50% here, which is below 4.5 to 1 on white'),
      ...pair('Text 3', 'rgb(0 0 0 / 0.55)', 'rgb(255 255 255 / 0.55)', 'Hints, times, the legend, marks, icons at rest. At least 4.6 to 1 on the panel and the well', 'The same, with at least 4.7 to 1'),
      ...pair('Preview', '#007be5', '#7cc4f8', 'The target, the mark in use, the dot of the instance, and the focus ring. The pill is #0d99ff with white text', 'The same. The pill is #0c8ce9 with white text, and the focus ring is #0d99ff'),
      ...pair('Preview text', '#0768cf', '#7cc4f8', 'Release, and a previewed state in the list. At least 4.5 to 1 on each fill'),
      ...pair('Preview, fill', '#e5f4ff', '#394360', 'The previewed row and the status line of a preview, as a selected layer in Figma. Hover and counts use #d9eeff. The line over the status line is #bde3ff', 'The same. Hover and counts use #404b70. The line is #4a5878'),
      ...pair('Live', '#009951', '#1bc47d', 'The dot of the live state, with a halo at 18%. Also the check after a copy', 'The same, with a halo at 20%'),
      ...pair('Warning', '#b86200', '#ffcd29', 'The icon of a warning. The note is rgb(255 205 41 / 0.2)', 'The same. The note is rgb(255 205 41 / 0.12)'),
      ...pair('Warning text', '#8f4c00', '#f7d15f', 'The text of a warning note'),
      ...pair('Danger', '#dc3412', '#fca397', 'The icon of a copy that failed. Its tooltip is #dc3412 with white text', 'The same. The tooltip stays #dc3412'),
      ...pair('String', '#008043', '#79d297', 'A string in the context'),
      ...pair('Number', '#8638e5', '#c4baff', 'A number in the context'),
      ...pair('Literal', '#0768cf', '#7cc4f8', 'true, false, null and undefined in the context'),
      ...pair('Tooltip', '#1e1e1e', '#171717', 'Tooltips, dark on the light panel. A shortcut is white at 60%, with no chip', 'Tooltips, with a rim of white at 10%'),
    ],
    type: [
      { name: 'Text', value: '11px / 20px, 450, Inter, 0.005em', use: 'The size, the weight and the letter spacing of the interface of Figma. Today the text is 12px' },
      { name: 'Title', value: '13px / 20px, 550', use: 'The header' },
      { name: 'Tab', value: '11px / 20px, 550', use: 'The three tabs. The weight is the same for a selected tab, so no label moves' },
      { name: 'Name', value: '11px / 20px, 450, Inter', use: 'State and machine names, at 550 for a previewed state. A name in a sentence is in system mono' },
      { name: 'Status', value: '11px, 550, then 450', use: 'Live or Preview, then the state and the source' },
      { name: 'Data', value: '11px / 22px, system mono', use: 'The lines of the context. The type and the payload of an event are 11px / 20px' },
      { name: 'Label', value: '11px / 16px, 550', use: 'Buttons. A source is 450, and a note is 11px / 18px, 450' },
      { name: 'Pill', value: '12px, 550', use: 'The label of the launcher during a preview' },
      { name: 'Numbers', value: 'tabular-nums', use: 'Counts and times, so that they do not shift' },
    ],
    form: [
      { name: 'Panel', value: '344px wide, radius 13px', use: 'The list and the settings are as high as their content. The machine page is min(520px, window - 76px)' },
      { name: 'Rim and shadow, light', value: '0 0 0 1px rgb(0 0 0 / 0.08), 0 10px 16px rgb(0 0 0 / 0.12), 0 2px 5px rgb(0 0 0 / 0.15)', use: 'With a hairline of black at 4% inside, over the content. No shadow has a color' },
      { name: 'Rim and shadow, dark', value: '0 0 0 1px rgb(0 0 0 / 0.5), 0 10px 24px rgb(0 0 0 / 0.45), 0 2px 5px rgb(0 0 0 / 0.35)', use: 'With a hairline of white at 8% inside, over the content' },
      { name: 'Grid', value: '16px, 40px', use: 'Content starts at 16px and ends 16px from the right. A glyph is in a 16px slot at 16px, and the text after it starts at 40px' },
      { name: 'Bars', value: '48px header, 36px tabs, 40px status line', use: 'The toolbar of a tab is 36px, and the footer of the list is 40px' },
      { name: 'Rows', value: '30px states and events, 40px machines, 22px context', use: 'A row is 6px inside the panel, with a radius of 5px. Today rows are 24px or 32px' },
      { name: 'Launcher', value: '36px, radius 9px', use: 'The pill is 36px high, with 12px at each end and the same radius' },
      { name: 'Controls', value: '28px, radius 5px', use: 'Icon buttons, text buttons, tabs and the source control, which has a thumb of radius 3px with a line of 1px. The instance chip is 24px with a hit target of 28px' },
      { name: 'Glyphs', value: '6px dot, 10px target, 8px ring', use: 'The dot has a 3px halo. Rings and the target have a 1.5px line' },
      { name: 'Marks', value: '6px circle, 5.3px square at 45 degrees', use: 'In two columns of 8px, so that each sign has its own line down the tree' },
      { name: 'Focus', value: '2px, blue, 2px offset', use: 'Outside a button, inside a row' },
      { name: 'Scroll thumb', value: '3px by 44px, 2px from the edge', use: 'It shows only when the area can scroll. The scrollbar of the system is off' },
    ],
    motion: [
      { name: 'Panel in', value: '180ms cubic-bezier(0.2, 0.8, 0.2, 1)', use: 'Fades, rises 6px and grows from 97%, from the corner of the launcher' },
      { name: 'Panel out', value: '120ms cubic-bezier(0.4, 0, 1, 1)', use: 'Fades, moves 4px and shrinks to 98%' },
      { name: 'Height', value: '220ms, the curve of Panel in', use: 'From the list to the machine page and back' },
      { name: 'Page', value: '180ms, same curve', use: 'The new page fades and slides 8px: from the right on the way in, from the left on the way back' },
      { name: 'Tab', value: '200ms fill, 120ms body', use: 'The fill slides to the selected tab, and the new body fades in' },
      { name: 'Status line', value: '200ms ease', use: 'The tint and the text cross-fade when a preview starts or ends' },
      { name: 'Launcher', value: '240ms width, then 160ms label', use: 'The pill grows, and the label fades in 110ms after the start. It closes in the same time' },
      { name: 'Hover and press', value: '80ms ease', use: 'The fill and the color of rows, tabs and buttons. The launcher is 120ms' },
      { name: 'Selection', value: '220ms cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'The target of a previewed state and the check of a copy pop in' },
      { name: 'Source and chevron', value: '200ms, 140ms', use: 'The thumb slides under the selected source. A chevron turns a quarter' },
      { name: 'Tooltip', value: '100ms, after 450ms', use: 'Shows after the pointer rests, and hides at once' },
      { name: 'Reduced motion', value: 'none', use: 'All animations and transitions are off. The scroll thumb stays, because it shows a position' },
    ],
  },
};

export function SlateSheet() {
  return <Sheet candidate={slate} />;
}
