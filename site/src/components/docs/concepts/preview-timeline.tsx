'use client';

import { cn } from 'cn';
import { type RefObject, useEffect, useReducer, useRef } from 'react';
import { BeatCaption, splitCode } from '@/components/docs/beat-caption';
import { Figure } from '@/components/docs/figure';
import { orderStates, stateViews } from './orders';
import { OrdersSketch } from './orders-sketch';
import { type Lane, type Marker, previewStory, type Segment } from './preview-story';

const BEAT_MS = 2600;
const LAST_BEAT_MS = 3600;

/**
 * The playhead takes this time to move to the next beat.
 * The sketch changes after `SWITCH_DELAY`, at about the time that the playhead crosses the edge of a segment.
 */
const MOVE = 'duration-900 ease-in-out motion-reduce:transition-none';
const SWITCH_DELAY = 'delay-400';

/**
 * `idle` is before the figure is in view. `paused` stops on a beat, because the figure is not in view,
 * or because the reader asks for reduced motion.
 */
type Playback = { status: 'idle' | 'playing' | 'paused'; beat: number };

type Action = { type: 'view'; visible: boolean } | { type: 'advance'; count: number } | { type: 'still'; beat: number };

function playback(state: Playback, action: Action): Playback {
  switch (action.type) {
    case 'view':
      if (action.visible) return { ...state, status: 'playing' };

      return state.status === 'playing' ? { ...state, status: 'paused' } : state;
    case 'advance':
      return state.status === 'playing' ? { ...state, beat: (state.beat + 1) % action.count } : state;
    case 'still':
      return { status: 'paused', beat: action.beat };
  }
}

/** Plays the beats while half of the figure is in view and the document is visible. */
function useBeats(target: RefObject<HTMLElement | null>, count: number): Playback {
  const [state, dispatch] = useReducer(playback, { status: 'idle', beat: 0 });

  useEffect(() => {
    const element = target.current;

    if (!element) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dispatch({ type: 'still', beat: count - 1 });

      return;
    }

    let intersecting = false;
    const update = () => dispatch({ type: 'view', visible: intersecting && document.visibilityState === 'visible' });

    // The root is the viewport, so the observer also sees the scroll of the inner element of the docs page.
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry?.isIntersecting ?? false;
        update();
      },
      { threshold: 0.5 },
    );

    observer.observe(element);
    document.addEventListener('visibilitychange', update);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [target, count]);

  const { status, beat } = state;

  useEffect(() => {
    if (status !== 'playing') return;
    const timer = setTimeout(() => dispatch({ type: 'advance', count }), beat === count - 1 ? LAST_BEAT_MS : BEAT_MS);

    return () => clearTimeout(timer);
  }, [status, beat, count]);

  return state;
}

/** The segment of a lane at the time `at`. A segment holds the time at its end, so the playhead at 1 is in the last one. */
function segmentAt(segments: readonly Segment[], at: number): Segment {
  const segment = segments.find(({ from, to }) => from < at && at <= to);

  if (!segment) throw new Error(`No segment at ${at}`);

  return segment;
}

const percent = (fraction: number) => `${fraction * 100}%`;

const captions = previewStory.beats.map((beat) => beat.caption);

/** The story of a preview: the real machine and what the components show, on two lanes over time. */
export function PreviewTimeline() {
  const figure = useRef<HTMLElement>(null);
  const { status, beat } = useBeats(figure, previewStory.beats.length);
  const at = previewStory.beats[beat]?.at ?? 0;
  const shown = segmentAt(previewStory.shown, at);
  const preview = shown.preview === true;
  // The story starts again at beat 0, and the playhead jumps back to it.
  const moving = beat > 0;

  return (
    <Figure
      ref={figure}
      aria-label={`Figure: ${previewStory.title}`}
      data-figure="preview-timeline"
      data-beat={beat}
      data-beats={previewStory.beats.length}
      data-status={status}
      className="p-6"
      footer={<BeatCaption captions={captions} beat={beat} />}
    >
      <div aria-hidden className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex shrink-0 flex-col items-center gap-2.5">
          <div
            data-sketches
            className={cn(
              'grid rounded-[0.7em] text-[16px] outline-2 outline-offset-2 transition-[outline-color] duration-200 motion-reduce:transition-none',
              preview ? 'outline-blue-500' : 'outline-transparent',
              moving && SWITCH_DELAY,
            )}
          >
            {orderStates.map((state) => (
              <div
                key={state}
                data-state={state}
                data-active={state === shown.state || undefined}
                className={cn(
                  '[grid-area:1/1] transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none',
                  state === shown.state ? 'visible opacity-100' : 'invisible opacity-0',
                  moving && SWITCH_DELAY,
                )}
              >
                <OrdersSketch view={stateViews[state]} className="h-full" />
              </div>
            ))}
          </div>
          <div className="flex h-4 items-center gap-1.5 text-xs text-muted-foreground">
            The components
            <span
              className={cn(
                'rounded-full px-1.5 text-[11px] leading-4 transition-colors duration-200 motion-reduce:transition-none',
                preview ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300' : 'bg-transparent text-transparent',
                moving && SWITCH_DELAY,
              )}
            >
              preview
            </span>
          </div>
        </div>
        <div className="w-full min-w-0 sm:flex-1">
          <div className="relative mb-1.5 h-4">
            <LaneLabel>The real machine</LaneLabel>
            <Markers lane="machine" at={at} moving={moving} />
          </div>
          <div className="relative">
            <LaneBar segments={previewStory.machine} at={at} moving={moving} />
            <div className="mt-3 mb-1.5 h-4">
              <LaneLabel>The components show</LaneLabel>
            </div>
            <LaneBar segments={previewStory.shown} at={at} moving={moving} />
            <div
              data-part="playhead"
              className={cn('absolute inset-y-0 z-20 w-px -translate-x-1/2 bg-foreground', moving && `transition-[left] ${MOVE}`)}
              style={{ left: percent(at) }}
            >
              <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-foreground" />
            </div>
          </div>
          <div className="relative h-5">
            <Markers lane="shown" at={at} moving={moving} />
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

/** A lane draws its segments up to the playhead. A faint track holds the place of the time after the playhead. */
function LaneBar({ segments, at, moving }: { segments: readonly Segment[]; at: number; moving: boolean }) {
  return (
    <div className="relative h-8 overflow-hidden rounded-lg bg-foreground/[0.03]">
      <div
        className={cn('absolute inset-0', moving && `transition-[clip-path] ${MOVE}`)}
        style={{ clipPath: `inset(0 ${percent(1 - at)} 0 0)` }}
      >
        {segments.map((segment) => (
          <div
            key={segment.from}
            data-segment={segment.state}
            className={cn(
              'absolute inset-y-0',
              segment.preview
                ? 'bg-blue-500/15 text-blue-700 ring-1 ring-blue-500/40 ring-inset dark:text-blue-300'
                : 'bg-foreground/[0.06] text-foreground',
              segment.from > 0 && !segment.preview && 'border-l border-input',
            )}
            style={{ left: percent(segment.from), width: percent(segment.to - segment.from) }}
          >
            {/* The name fits in the part of the segment before the playhead, so a long name gets an ellipsis, not a cut. */}
            <div
              className={cn('@container h-full', moving && `transition-[width] ${MOVE}`)}
              style={{ width: percent(Math.min(1, Math.max(0, (at - segment.from) / (segment.to - segment.from)))) }}
            >
              <span className="hidden truncate px-1.5 font-mono text-xs leading-8 sm:px-2 @min-[2.5rem]:block">{segment.state}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The label of a marker ends at its tick, on the side of the time before the playhead.
 * A label shows after the playhead passes its tick, so the playhead never crosses a label.
 */
function Markers({ lane, at, moving }: { lane: Lane; at: number; moving: boolean }) {
  const above = lane === 'machine';

  return previewStory.markers
    .filter((marker) => marker.lane === lane)
    .map((marker) => {
      const reached = at >= marker.at;

      return (
        <div
          key={marker.label}
          data-marker={marker.label}
          data-reached={reached}
          className={cn(
            'absolute flex gap-1',
            above ? 'bottom-[-6px] items-end' : 'top-0 items-start',
            reached ? 'opacity-100' : 'opacity-0',
            reached && moving ? `transition-opacity duration-300 ${SWITCH_DELAY} motion-reduce:transition-none` : 'transition-none',
          )}
          style={{ right: percent(1 - marker.at) }}
        >
          <MarkerLabel marker={marker} above={above} />
          <span className="h-2 w-px translate-x-1/2 bg-muted-foreground/60" />
        </div>
      );
    });
}

function MarkerLabel({ marker, above }: { marker: Marker; above: boolean }) {
  return (
    <span
      className={cn(
        'text-[11px] leading-4 whitespace-nowrap text-muted-foreground',
        above ? 'mb-1.5' : 'mt-1',
        marker.wide && 'hidden sm:inline',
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
