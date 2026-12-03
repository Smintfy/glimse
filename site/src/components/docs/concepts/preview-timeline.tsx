'use client';

import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BeatCaption, splitCode } from '@/components/docs/beat-caption';
import { Figure } from '@/components/docs/figure';
import type { Clock } from '@/components/docs/panel-demo/clock';
import { fadeThrough } from '@/components/docs/panel-demo/fade-through';
import { PlaybackButton, usePlayback } from '@/components/docs/playback';
import { reducedMotion, useActive } from './cursor-script';
import { stateViews } from './orders';
import { OrdersSketch } from './orders-sketch';
import { previewStory } from './preview-story';
import type { Lane, Marker, Segment } from './preview-story';

const captions = previewStory.beats.map((beat) => beat.caption);

/** The time for the playhead to cross the whole story, in ms. The playhead moves at one speed, as a clock does. */
const STORY_MS = 3200;

/** The time to read a caption before the next beat starts, in ms. */
const READ_MS = 2400;

/** Moves the playhead from one time to another on animation frames, at the speed of `STORY_MS`. */
function advance(from: number, to: number, setAt: (at: number) => void, clock: Clock, signal: AbortSignal): Promise<void> {
  const duration = (to - from) * STORY_MS;

  if (reducedMotion() || duration <= 0) {
    setAt(to);

    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const start = clock.now();

    const step = () => {
      const part = Math.min(1, (clock.now() - start) / duration);
      setAt(from + (to - from) * part);

      if (part < 1) {
        frame = requestAnimationFrame(step);

        return;
      }

      signal.removeEventListener('abort', abort);
      resolve();
    };

    const abort = () => {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    };

    let frame = requestAnimationFrame(step);
    signal.addEventListener('abort', abort, { once: true });
  });
}

/**
 * Plays the story in a loop until the signal aborts. The playhead sweeps from the start to the end of each beat in turn.
 * At the end of a loop, the lanes fade out before they empty and fade in after, so the reset does not show.
 */
async function play(
  lanes: HTMLElement,
  setBeat: (beat: number) => void,
  setAt: (at: number) => void,
  clock: Clock,
  signal: AbortSignal,
): Promise<void> {
  setAt(0);

  for (;;) {
    let at = 0;

    for (const [index, beat] of previewStory.beats.entries()) {
      setBeat(index);
      await advance(at, beat.at, setAt, clock, signal);
      at = beat.at;
      await clock.sleep(READ_MS, signal);
    }

    // flushSync puts the empty lanes in the DOM before the lanes fade in.
    await fadeThrough(lanes, clock, signal, () =>
      flushSync(() => {
        setAt(0);
        setBeat(0);
      }),
    );
  }
}

/** The segment of a lane at the time `at`. A segment holds the time at its end, so the playhead at 1 is in the last one. */
function segmentAt(segments: ReadonlyArray<Segment>, at: number): Segment {
  const segment = segments.find(({ from, to }) => from < at && at <= to) ?? segments[0];

  if (!segment) {
    throw new Error('A lane has no segments');
  }

  return segment;
}

const percent = (fraction: number) => `${fraction * 100}%`;

/** The story of a preview: the components above two lanes that show the real machine and what the components show. */
export function PreviewTimeline() {
  const figure = useRef<HTMLElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0);
  const [at, setAt] = useState(0);
  const active = useActive(figure);
  const { clock, paused, toggle } = usePlayback();
  // A paused figure keeps its frame when it leaves the view. It does not start again from the first beat.
  const running = active || paused;
  const shown = segmentAt(previewStory.shown, at);
  const preview = shown.preview === true;

  useEffect(() => {
    const lanesElement = lanes.current;

    if (!running || !lanesElement) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    play(lanesElement, setBeat, setAt, clock, signal).catch((error: unknown) => {
      if (!signal.aborted) {
        // oxlint-disable-next-line no-console -- An error that ends the player shows in the console, where a developer looks for it.
        console.error(error);
      }
    });

    return () => controller.abort();
  }, [running, clock]);

  return (
    <Figure
      ref={figure}
      aria-label={`Figure: ${previewStory.title}`}
      data-figure="preview-timeline"
      data-beat={beat}
      data-beats={captions.length}
      data-active={active}
      className="relative p-6"
      footer={<BeatCaption captions={captions} beat={beat} />}
    >
      <PlaybackButton paused={paused} onToggle={toggle} />
      <div aria-hidden className="flex flex-col items-center gap-8">
        <div
          data-sketches
          className={cn(
            'grid rounded-[0.7em] text-[16px] outline-2 outline-offset-2 transition-[outline-color] duration-200 motion-reduce:transition-none',
            preview ? 'outline-sky-600' : 'outline-transparent',
          )}
        >
          {/* One sketch, so the card, the heading and the button stay, and only the parts that change crossfade. */}
          {/* The height of the tallest view, so the figure keeps its size. */}
          <OrdersSketch view={stateViews[shown.state]} className="h-[6.65em]" />
        </div>
        <div ref={lanes} className="w-full max-w-[520px] min-w-0">
          <div className="relative mb-2 h-4">
            <LaneLabel>The real machine</LaneLabel>
            <Markers lane="machine" at={at} />
          </div>
          <div className="relative">
            <LaneBar segments={previewStory.machine} at={at} />
            <div className="mt-3 mb-2 h-4">
              <LaneLabel>The components show</LaneLabel>
            </div>
            <LaneBar segments={previewStory.shown} at={at} />
            {/* The playhead extends past the lanes, and a ring of the card color separates it from the segments. */}
            <div
              data-part="playhead"
              className="absolute -inset-y-1.5 z-20 w-[1.5px] -translate-x-1/2 rounded-full bg-foreground ring-2 ring-card"
              style={{ left: percent(at) }}
            />
          </div>
          <div className="relative h-5">
            <Markers lane="shown" at={at} />
          </div>
        </div>
      </div>
    </Figure>
  );
}

/** The playhead crosses the label, so the label has the color of the card behind its text. */
function LaneLabel({ children }: { children: string }) {
  return <span className="relative z-30 inline-block bg-card pr-1.5 align-top text-xs leading-4 text-muted-foreground">{children}</span>;
}

/**
 * A lane draws its segments up to the playhead. A faint track holds the place of the time after the playhead.
 * The segment at the playhead grows with it, so its rounded end stays clear of the playhead and its ring.
 * The segment at the playhead has a ring, as the current state has in the State machines figure. A preview is blue.
 */
function LaneBar({ segments, at }: { segments: ReadonlyArray<Segment>; at: number }) {
  const current = segmentAt(segments, at);

  return (
    <div className="relative h-7 rounded-md bg-foreground/[0.03]">
      {segments
        .filter((segment) => segment.from < at)
        .map((segment) => {
          const isCurrent = segment === current;
          const end = Math.min(at, segment.to);

          return (
            <div
              key={segment.from}
              data-segment={segment.state}
              data-current={isCurrent}
              className={cn(
                'absolute inset-y-0 overflow-hidden rounded-md',
                segment.preview ? 'bg-sky-600/15 text-sky-700 dark:text-sky-300' : 'bg-accent',
                !segment.preview && (isCurrent ? 'text-foreground' : 'text-muted-foreground'),
                // The ring is on an overlay, because an inset shadow paints below the text that the playhead cuts.
                isCurrent && "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-[1.5px] after:ring-inset after:content-['']",
                isCurrent && (segment.preview ? 'after:ring-sky-600' : 'after:ring-foreground'),
              )}
              // A gap of 2 px between two segments, in place of a border. The segment at the playhead ends 4 px before it.
              style={{
                left: `calc(${percent(segment.from)} + 1px)`,
                width: `calc(${percent(end - segment.from)} - ${isCurrent ? 5 : 2}px)`,
              }}
            >
              {/* The playhead cuts a long name. */}
              <span className="block px-1.5 font-mono text-xs leading-7 whitespace-nowrap sm:px-2">{segment.state}</span>
            </div>
          );
        })}
    </div>
  );
}

/**
 * The label of a marker ends at its tick, on the side of the time before the playhead.
 * A label shows after the playhead passes its tick, so the playhead never crosses a label.
 * The tick grows out of the lane, and the label grows out of the end of the tick.
 * A marker hides with no transition, because the lanes are invisible when the loop starts again.
 */
function Markers({ lane, at }: { lane: Lane; at: number }) {
  const above = lane === 'machine';

  return previewStory.markers
    .filter((marker) => marker.lane === lane)
    .map((marker) => {
      const reached = at > marker.at;

      return (
        <div
          key={marker.label}
          data-marker={marker.label}
          data-reached={reached}
          className={cn('absolute flex gap-1', above ? 'bottom-[-8px] items-end' : 'top-0 items-start')}
          style={{ right: percent(1 - marker.at) }}
        >
          <MarkerLabel marker={marker} above={above} reached={reached} />
          <span
            className={cn(
              'h-2 w-px translate-x-1/2 bg-muted-foreground/60',
              above ? 'origin-bottom' : 'origin-top',
              reached
                ? 'transition-[opacity,scale] duration-150 ease-out-strong motion-reduce:transition-opacity'
                : 'scale-y-0 opacity-0 transition-none motion-reduce:scale-y-100',
            )}
          />
        </div>
      );
    });
}

function MarkerLabel({ marker, above, reached }: { marker: Marker; above: boolean; reached: boolean }) {
  return (
    <span
      className={cn(
        'text-[11px] leading-4 whitespace-nowrap text-muted-foreground',
        // The corner of the label at the end of the tick.
        above ? 'mb-2 origin-bottom-right' : 'mt-1.5 origin-top-right',
        marker.wide && 'hidden sm:inline',
        reached
          ? 'transition-[opacity,scale,translate] delay-75 duration-300 ease-out-strong motion-reduce:transition-opacity motion-reduce:delay-0'
          : cn(
              'scale-90 opacity-0 transition-none motion-reduce:translate-y-0 motion-reduce:scale-100',
              above ? 'translate-y-1' : '-translate-y-1',
            ),
      )}
    >
      {splitCode(marker.label).map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} className="font-mono">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}
