// The story of the Previews figure. Pure data, so the Markdown copy of the page can read it on the server.

import type { OrdersState } from './orders';

/** One state on a lane of the timeline. `from` and `to` are fractions of the length of the story. */
export type Segment = { state: OrdersState; from: number; to: number; preview?: true };

export type PreviewStory = {
  /** The accessible name of the figure is "Figure: <title>". */
  title: string;
  /** The states of the real machine. */
  machine: readonly Segment[];
  /** The states that the components show. */
  shown: readonly Segment[];
  /** `at` is the time of the playhead when the beat ends, as a fraction of the length of the story. A caption can have code in backticks. */
  beats: readonly { caption: string; at: number }[];
};

export const previewStory: PreviewStory = {
  title: 'A preview and the real machine',
  machine: [
    { state: 'idle', from: 0, to: 0.1 },
    { state: 'loading', from: 0.1, to: 0.56 },
    { state: 'success', from: 0.56, to: 1 },
  ],
  shown: [
    { state: 'idle', from: 0, to: 0.1 },
    { state: 'loading', from: 0.1, to: 0.34 },
    { state: 'failure', from: 0.34, to: 0.8, preview: true },
    { state: 'success', from: 0.8, to: 1 },
  ],
  beats: [
    { caption: 'The machine is in `loading`, and the components show `loading`.', at: 0.24 },
    { caption: 'You select `failure`. The components show `failure`, and the machine stays in `loading`.', at: 0.45 },
    { caption: 'The request succeeds. The machine goes to `success`, and the components continue to show `failure`.', at: 0.68 },
    { caption: 'You release the preview. The components show `success`, which is the real state at that time.', at: 1 },
  ],
};
