// What the bar and the panel show, as functions of the scene and the view. The components only render the results.

import { findEntry, type Scene, type View } from '@/app/redesign/_board/scene';

/**
 * `closed` is the tile. `bar` is the toolbar with no panel. `pick` is the toolbar while the user picks a machine in the app.
 * `panel` is the toolbar with the panel. A specimen and the store give `panel` when the overlay is open.
 */
export type Mode = 'closed' | 'bar' | 'pick' | 'panel';

export function modeOf(view: View): Mode {
  if (!view.open) return 'closed';

  if (view.popover === 'pick') return 'pick';

  return view.popover === 'none' ? 'bar' : 'panel';
}

/** The count of the states that the user previews, in all the machines. Release all shows it. */
export function previewedStates(scene: Scene): number {
  return Object.values(scene.previews).reduce((count, preview) => count + preview.requested.length, 0);
}

export const DOCS_URL = '/docs';

export type ToolId = 'corner' | 'pick' | 'panel' | 'settings' | 'docs';

/** The tools in the order of the screen, from left to right. Only the corner button changes its end with the corner. */
const TOOLS_IN_ORDER = ['pick', 'panel', 'settings', 'docs'] as const;

/** The distance from the corner end of the bar to the center of the corner button, and to the center of the tool that is next to it. */
const CORNER_CENTER = 20;
const FIRST_TOOL_CENTER = 57;

/** The distance between the centers of two tools: a 32px button and a 2px gap. */
const TOOL_PITCH = 34;

/**
 * The distance from the corner end of the bar to the center of a control, in px. A tooltip of the bar opens there.
 * In a right corner the last tool is next to the corner button. In a left corner the first tool is.
 */
export function toolCenter(id: ToolId, right: boolean): number {
  if (id === 'corner') return CORNER_CENTER;
  const index = TOOLS_IN_ORDER.indexOf(id);

  return FIRST_TOOL_CENTER + (right ? TOOLS_IN_ORDER.length - 1 - index : index) * TOOL_PITCH;
}

export interface LabelParts {
  /** The label that the app gave, or else the id of the machine. */
  name: string;
  /** The place of the instance among the instances of its machine. Undefined when the machine has one instance, which needs no number. */
  ordinal: number | undefined;
}

/**
 * The mock scene has the label of an instance as one text, `card-form · 1`.
 * The registry of kotick has the two values apart, so a build takes them from there.
 */
function splitLabel(label: string): { name: string; ordinal: number | undefined } {
  const match = /^(.*) · (\d+)$/.exec(label);

  return match ? { name: match[1], ordinal: Number(match[2]) } : { name: label, ordinal: undefined };
}

/** What the overlay says to name an instance: `card-form` for the only instance of a machine, `toast 2` for one of more. */
export function instanceParts(scene: Scene, instanceKey: string): LabelParts {
  const entry = findEntry(scene, instanceKey);

  if (!entry) return { name: instanceKey, ordinal: undefined };
  const { name, ordinal } = splitLabel(entry.instance.label);

  return { name, ordinal: entry.machine.instances.length > 1 ? ordinal : undefined };
}

/** The label as plain text, for a place that takes only text: an option of a native select, an accessible name. */
export function plainLabel({ name, ordinal }: LabelParts): string {
  return ordinal === undefined ? name : `${name} ${ordinal}`;
}
