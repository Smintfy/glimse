// The story of the flags figure of the Concepts page. Pure data, so the Markdown copy of the page can read it on the server.

import { orderFlags, statesOfFlags } from './orders';
import type { OrdersFlag, OrdersFlags } from './orders';

/**
 * The flag that the cursor turns on or off in each step. Each step changes one flag, and the order is a Gray code:
 * the eight steps show each combination one time, and the last step goes back to no flags.
 */
const toggles: ReadonlyArray<OrdersFlag> = ['isLoading', 'error', 'isLoading', 'orders', 'isLoading', 'error', 'isLoading', 'orders'];

export const noFlags: OrdersFlags = { isLoading: false, error: false, orders: false };

const code = (text: string) => `\`${text}\``;

function andList(items: ReadonlyArray<string>): string {
  if (items.length < 3) {
    return items.join(' and ');
  }

  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}

/** The caption of a combination. It names the state, or the states that the page shows parts of. A caption can have code in backticks. */
function verdict(flags: OrdersFlags): string {
  const states = statesOfFlags(flags);

  if (states.length === 1) {
    return `This is the ${code(states[0] ?? 'idle')} state.`;
  }

  return `Not a state. The page shows parts of ${andList(states.map(code))} at the same time.`;
}

/** The flags that are set, as a sentence for the Markdown copy, where the switches do not show. */
export function flagsText(flags: OrdersFlags): string {
  const set = orderFlags.filter((flag) => flags[flag]).map(code);

  if (set.length === 0) {
    return 'No flag is set.';
  }

  return `${andList(set)} ${set.length === 1 ? 'is' : 'are'} set.`;
}

export type FlagBeat = { flags: OrdersFlags; caption: string };

function toggle(flags: OrdersFlags, flag: OrdersFlag): OrdersFlags {
  return { ...flags, [flag]: !flags[flag] };
}

/** The combination before each step. Step `index` goes from beat `index` to the next beat, and the last step goes to beat 0. */
function beatsOfToggles(): Array<FlagBeat> {
  const beats: Array<FlagBeat> = [];
  let flags = noFlags;

  for (const flag of toggles) {
    beats.push({ flags, caption: verdict(flags) });
    flags = toggle(flags, flag);
  }

  if (orderFlags.some((flag) => flags[flag])) {
    throw new Error('[flag-story] The last step must go back to no flags.');
  }

  return beats;
}

export const flagStory = {
  /** The accessible name of the figure is "Figure: <title>". */
  title: 'The eight combinations of the three flags',
  toggles,
  beats: beatsOfToggles(),
};
