// The story of the Previews figure. Pure data, so the Markdown copy of the page can read it on the server.

import type { OrdersState } from './orders';

/** One state on a lane of the timeline. `from` and `to` are fractions of the length of the story. */
export type Segment = { state: OrdersState; from: number; to: number; preview?: true };

export type Lane = 'machine' | 'shown';

/**
 * An event on the timeline, at the fraction `at`. A marker of the machine lane is above it, a marker of the shown lane is below it.
 * The label can have code in backticks. `wide` hides the label in a narrow column, where it has no space, and keeps the tick.
 */
export type Marker = { label: string; lane: Lane; at: number; wide?: true };

export type PreviewStory = {
  /** The accessible name of the figure is "Figure: <title>". */
  title: string;
  /** The states of the real machine. */
  machine: ReadonlyArray<Segment>;
  /** The states that the components show. */
  shown: ReadonlyArray<Segment>;
  markers: ReadonlyArray<Marker>;
  /** `at` is the time of the playhead when the beat ends, as a fraction of the length of the story. A caption can have code in backticks. */
  beats: ReadonlyArray<{ caption: string; at: number }>;
};

const LOAD = 0.12;
const SELECT = 0.34;
const DONE = 0.56;
const RELEASE = 0.8;

export const previewStory: PreviewStory = {
  title: 'A preview and the real machine',
  machine: [
    { state: 'idle', from: 0, to: LOAD },
    { state: 'loading', from: LOAD, to: DONE },
    { state: 'success', from: DONE, to: 1 },
  ],
  shown: [
    { state: 'idle', from: 0, to: LOAD },
    { state: 'loading', from: LOAD, to: SELECT },
    { state: 'failure', from: SELECT, to: RELEASE, preview: true },
    { state: 'success', from: RELEASE, to: 1 },
  ],
  markers: [
    { label: 'select `failure`', lane: 'shown', at: SELECT },
    { label: 'the request succeeds', lane: 'machine', at: DONE, wide: true },
    { label: 'release', lane: 'shown', at: RELEASE },
  ],
  beats: [
    { caption: 'The machine is in `loading`, and the components show `loading`.', at: SELECT },
    { caption: 'You select `failure`. The components show `failure`, and the machine stays in `loading`.', at: 0.48 },
    { caption: 'The request succeeds. The machine goes to `success`, and the components continue to show `failure`.', at: RELEASE },
    { caption: 'You release the preview. The components show `success`, which is the real state at that time.', at: 1 },
  ],
};
