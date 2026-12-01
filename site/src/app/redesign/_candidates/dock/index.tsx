'use client';

import type { Candidate } from '@/app/redesign/_board/candidate';
import { lineupEntry } from '@/app/redesign/_board/lineup';
import { Sheet } from '@/app/redesign/_board/sheet';
import { DockOverlay } from './overlay';
import { DockParts } from './parts';

export const dock: Candidate = {
  entry: lineupEntry('dock'),
  pitch:
    'This is the sketch. The toolbar of Remote stays, with four tools in place of a stepper and five popovers. The panel of today comes back under it as one piece: the machine list, then a machine page with three tabs. The look is flat: one dark surface, one gray for a control that is on, one blue for a preview. And the toolbar keeps the drag of the bubble of today, so the user can put it in any corner.',
  changes: [
    'The bubble opens into a toolbar: Pick, Machines, Settings, Documentation and Close. Close is where the mark was, so one place opens and closes.',
    'The user can drag the tile or the toolbar to a corner. A flick is enough. The panel goes away during the move and comes back from the new corner.',
    'The toolbar is at the corner, and the panel opens away from the edge: under the toolbar in a top corner, as in the sketch, and over it in a bottom corner.',
    'The Machines tool shows and hides the panel. So the toolbar can stay on the page with no panel.',
    'A machine page has three tabs and one height of 380px. No tab and no row moves when a tab, a note or a preview changes the content.',
    'The overlay has ten colors, and three steps of the text color for its wells, fills and lines. One gray means on or under the pointer, and one blue means preview. The marks R and F have no color, and the mark of the source in use is filled.',
    'The dot of a state is in the column of the chevron. So the name of a state does not move when its preview starts.',
    'The context and the blocked events are each in a well, with the controls at its top.',
    'A change that starts with a key has no animation. The first tooltip waits 400ms, and the next ones show at once.',
  ],
  costs: [
    'Pick needs a link from an element of the app to its machine. Kotick has no such link today. The mock app names its machine in an attribute.',
    'The sketch does not say what the cursor and the globe do. Pick and Documentation are my reading.',
    'The machine page of the sketch names no machine. This one has the id of the machine in the header, in place of the word Machines.',
    'The tile has a dot during a preview, not a number. The number is on Release all, in the panel.',
    'The tree and the context are not in view together. The same is true for Slate and Remote.',
    'The text has the fonts of the system, so its look and the widths of its words differ between macOS, Windows and Linux.',
    'A tooltip of the toolbar opens over the header of the panel while the panel is open.',
    'The thumb of a scroll area shows the position, and the user cannot drag it.',
  ],
  stageWidth: 400,
  Overlay: DockOverlay,
  Parts: DockParts,
  stress: true,
  spec: {
    colors: [
      { name: 'Surface', value: '#1e1e1e', use: 'The tile, the toolbar and the panel. Measured in the sketch' },
      { name: 'Text', value: '#eaeaea', use: 'Names, titles, values, icons of the toolbar, the dot of the live state. 13.9 to 1 on the surface' },
      { name: 'Muted', value: '#a8a8a8', use: 'Group names, idle tabs, notes, the path, payloads, the letters of a mark. 7.0 to 1 on the surface, 4.7 to 1 on a fill in a well' },
      { name: 'Well', value: 'rgb(234 234 234 / 0.05)', use: 'Text at 5%, #282828 on the surface. The box of the context and of the events, a neutral note' },
      { name: 'Fill', value: 'rgb(234 234 234 / 0.1)', use: 'Text at 10%, #323232 on the surface. A row or a tool under the pointer or pressed, a tool that is on, the selected tab, the source control under the pointer. Also each line' },
      { name: 'Fill, strong', value: 'rgb(234 234 234 / 0.2)', use: 'Text at 20%, #474747 on the surface. A chip, a count, the mark of the source in use. Also each outline: a mark, a keycap, the child tag, the divider of the toolbar' },
      { name: 'Blue', value: '#0c8ce9', use: 'A preview: its dot, and its row at 14% over the surface. Also the Pick tool and the focus ring. 4.7 to 1 on the surface as a dot. Measured in the sketch' },
      { name: 'Warning', value: '#f0b429', use: 'The text and the icon of a warning. Its fill is the same color at 14% over the surface. 6.7 to 1' },
      { name: 'Danger', value: '#ff8177', use: 'Copy failed' },
      { name: 'Tooltip', value: '#000000', use: 'Tooltips and the name on the frame of the Pick tool, with Text on it and the shortcut in Muted' },
      { name: 'Context, key', value: '#c084fc', use: 'The name of a value in the Context tab, for example query. The same purple as in the panel of today' },
      { name: 'Context, string', value: '#4ade80', use: 'A text value in the Context tab, for example "linen tote"' },
      { name: 'Context, number', value: '#60a5fa', use: 'A number in the Context tab. Also true, false and null' },
    ],
    type: [
      { name: 'Text', value: '13px / 18px, 400, system sans', use: 'Most text: titles, tabs, the source control, chips, Release all, settings, notes, empty states' },
      { name: 'Identifier', value: '13px / 18px, 400, system mono', use: 'Machine names, state names, event types and payloads, the id of a machine in the header. The context has 20px lines' },
      { name: 'Small', value: '11px / 16px, 400', use: 'Counts, tooltips, the details of an event, group titles in Settings, keycaps' },
      { name: 'Small, mono', value: '11px / 16px, 400, system mono', use: 'The path, the marks R and F, the child tag, the instance chip, the name on the Pick frame' },
      { name: 'Fonts', value: 'system-ui, ui-monospace', use: 'The overlay ships no font. In Chrome on macOS the text is San Francisco, and an identifier is Menlo' },
      { name: 'Weight', value: '400', use: 'No text is medium or bold. A title differs from other text by its place, not by its weight' },
      { name: 'Numbers', value: 'tabular-nums', use: 'Counts, so that they do not shift' },
    ],
    form: [
      { name: 'Tile', value: '40px, radius 8px', use: 'The closed overlay, 16px from the corner. It is the toolbar at its least width' },
      { name: 'Toolbar', value: '179px by 40px, radius 8px, 4px inset', use: 'Five buttons of 32px with radius 5px, 2px apart, and a 1px divider before Close' },
      { name: 'Panel', value: '320px wide, radius 12px', use: '8px from the toolbar. As high as the list, at most 380px. A machine page is 380px high' },
      { name: 'Header', value: '40px', use: 'The title, a count, and the path at the far end. A machine page has Back and the id of the machine' },
      { name: 'Tabs', value: '28px high in a 41px row, radius 6px', use: '8px of padding on each side of a label, 4px between tabs' },
      { name: 'Rows', value: '28px: list, tree, events, settings, Release all', use: 'Radius 6px, 8px from the edge of the panel. Tree rows are 2px apart, and an event row is 3px from its line. A level of the tree is 20px' },
      { name: 'Well', value: 'radius 8px, 8px inset', use: 'It fills the tab. The controls at its top are 24px high. A line of the context is 20px' },
      { name: 'Mark', value: '16px, radius 4px', use: 'At the end of a row. A mark that is alone is at the end, so an R with no F is under the F of the row above' },
      { name: 'Dot', value: '6px', use: 'The text color for the live state, a ring for a live state under a preview, blue with a halo for a preview' },
      { name: 'Shadow', value: '0 6px 20px -4px rgb(0 0 0 / 0.22)', use: 'One soft shadow under each surface. No rim light and no gradient' },
      { name: 'Scroll thumb', value: '4px wide', use: 'Over the content, and only while the pointer is in the area. The scrollbar of the system is hidden, so it takes no width' },
      { name: 'Focus', value: '2px #0c8ce9', use: '1px outside a button, 2px inside a row' },
    ],
    motion: [
      { name: 'Easing', value: 'cubic-bezier(0.23, 1, 0.32, 1)', use: 'A strong ease-out for each change of size and place. Colors use ease' },
      { name: 'Press', value: 'scale 0.95 in 160ms', use: 'Tools and icon buttons. A tab, the source control and a row keep their size' },
      { name: 'Hover', value: 'none on a row', use: 'The fill of a row shows and goes at once. On a tool or an icon button it shows at once, and fades in 150ms when the pointer goes' },
      { name: 'Toolbar in', value: '220ms', use: 'The tile grows from the corner. The tools fade in together from a 2px blur, at their full size, from 40ms on' },
      { name: 'Toolbar out', value: '160ms', use: 'The tools fade in 80ms, together. The mark and the cross change places with a 2px blur' },
      { name: 'Panel in', value: '180ms', use: 'Fades and grows from 97%, from the corner button of the toolbar' },
      { name: 'Panel out', value: '120ms', use: 'The exit is faster than the entrance' },
      { name: 'Tab', value: '200ms', use: 'A clip path slides a copy of the tabs that has the selected look, so the fill and the text color move as one shape' },
      { name: 'Tooltip', value: '125ms, after 400ms', use: 'For 400ms after a tooltip hides, the next one shows at once with no fade. A press hides it' },
      { name: 'Drag', value: 'after 5px', use: 'The bar follows the pointer. Past an edge of the window it follows with resistance, at most 44px' },
      { name: 'Snap', value: 'spring, stiffness 400, damping 34', use: 'It starts with the speed of the pointer, and goes to the corner that the bar would reach if it kept that speed' },
      { name: 'Keyboard', value: 'none', use: 'A change that starts with a key has no transition' },
      { name: 'Reduced motion', value: 'fades only', use: 'No change of size or place. The bar goes to its corner at once' },
    ],
  },
};

export function DockSheet() {
  return <Sheet candidate={dock} />;
}
