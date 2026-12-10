// The story of the State machines figure. Pure data, so the Markdown copy of the page can read it on the server.

import type { OrdersEvent } from './orders';

/** What starts a beat: a click of the cursor on the button of the component, or the end of the request. */
export type Cue = { event: OrdersEvent; by: 'click' | 'request' };

export type StateStory = {
  /** The accessible name of the figure is "Figure: <title>". */
  title: string;
  /** The first beat has no cue, because the machine starts in `idle`. A caption can have code in backticks. */
  beats: readonly [{ caption: string }, ...Array<{ caption: string; cue: Cue }>];
};

export const stateStory: StateStory = {
  title: 'The orders machine and its component',
  beats: [
    { caption: 'The machine starts in `idle`. The diagram highlights the events that the current state accepts.' },
    {
      caption: 'A click on Load sends `LOAD`. `idle` accepts it, so the machine goes to `loading`.',
      cue: { event: 'LOAD', by: 'click' },
    },
    {
      caption: 'A second click sends `LOAD` again. `loading` does not accept it, so the machine ignores it.',
      cue: { event: 'LOAD', by: 'click' },
    },
    { caption: 'The request fails. The machine goes to `failure`, which accepts `RETRY`.', cue: { event: 'FAIL', by: 'request' } },
    { caption: 'A click on Retry sends `RETRY`. The machine goes to `loading` again.', cue: { event: 'RETRY', by: 'click' } },
    { caption: 'The request succeeds. The machine goes to `success`, which accepts no events.', cue: { event: 'DONE', by: 'request' } },
  ],
};
