// The six candidates, as plain data. The layout reads it on the server, so it imports no component.

export interface LineupEntry {
  /** The URL segment under /redesign. */
  id: 'hairline' | 'slate' | 'capsule' | 'bench' | 'remote' | 'dock';
  index: number;
  name: string;
  /** A few words for the switcher and the overview. */
  tagline: string;
  /** What stays on the page while the panel is closed. */
  launcher: string;
  /** How the user gets from one machine to another, and to the parts of a machine. */
  navigation: string;
  /** The size of the open panel. */
  size: string;
  theme: string;
  /** How much of the overlay a build of this candidate changes. */
  build: string;
}

export const lineup: readonly LineupEntry[] = [
  {
    id: 'hairline',
    index: 1,
    name: 'Hairline',
    tagline: 'The panel of today, built with care',
    launcher: 'A 36px bubble with the seal mark',
    navigation: 'List, then one page with all the sections, as today',
    size: '320px wide, as high as its content',
    theme: 'Dark on every page',
    build: 'Small. The same components with new classes, and one new icon column in the tree',
  },
  {
    id: 'slate',
    index: 2,
    name: 'Slate',
    tagline: 'Tabs, a status line, the look of Figma',
    launcher: 'A 36px bubble that turns into a pill during a preview',
    navigation: 'List, then a page with three tabs and a status line',
    size: '344px wide, a fixed 520px high on a machine page',
    theme: 'Follows the color scheme of the page',
    build: 'Medium. Tabs and the status line are new, each token needs a light value, and the overlay ships Inter',
  },
  {
    id: 'capsule',
    index: 3,
    name: 'Capsule',
    tagline: 'A status pill that grows into the panel',
    launcher: 'A pill that names the machine and its state',
    navigation: 'The pill becomes the toolbar at the bottom of the panel',
    size: '348px wide, a fixed 540px high',
    theme: 'Dark on every page',
    build: 'Large. The launcher and the panel become one element that changes size',
  },
  {
    id: 'bench',
    index: 4,
    name: 'Bench',
    tagline: 'A three-column inspector for wide screens',
    launcher: 'A 32px square with the seal mark',
    navigation: 'Three columns side by side: machines, states, then context or events',
    size: '720px wide and 440px high. One column at a time in a narrow window',
    theme: 'Dark on every page',
    build: 'Large. A new layout, and a second layout for narrow windows',
  },
  {
    id: 'remote',
    index: 5,
    name: 'Remote',
    tagline: 'A toolbar that steps through the states',
    launcher: 'A 40px tile that opens into a toolbar',
    navigation: 'Previous and next on the toolbar, and a popover for each part',
    size: 'A 40px toolbar with one 320px popover at a time. Two rows in a narrow window',
    theme: 'Dark on every page',
    build: 'Large. The panel is replaced with a toolbar and five popovers',
  },
  {
    id: 'dock',
    index: 6,
    name: 'Dock',
    tagline: 'The sketch: a flat toolbar that you drag to a corner',
    launcher: 'A 40px tile that opens into a toolbar of four tools',
    navigation: 'List, then a page with three tabs, as in Slate. The toolbar shows and hides the panel',
    size: 'A 40px toolbar with a 320px panel. A fixed 380px high on a machine page',
    theme: 'Dark on every page',
    build: 'Medium. The bubble becomes the toolbar and keeps its drag. Tabs are new, and Pick needs a new API',
  },
];

export function lineupEntry(id: LineupEntry['id']): LineupEntry {
  const entry = lineup.find((candidate) => candidate.id === id);

  if (!entry) throw new Error(`The lineup has no candidate with the id ${id}.`);

  return entry;
}
