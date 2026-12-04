'use client';

import { cn } from 'cn';
import { useEffect, useRef, useState } from 'react';
import { BeatCaption } from '@/components/docs/beat-caption';
import { Figure } from '@/components/docs/figure';
import type { Clock } from '@/components/docs/panel-demo/clock';
import { DemoCursor } from '@/components/docs/panel-demo/cursor';
import { seeded } from '@/components/docs/panel-demo/motion';
import { PlaybackButton, usePlayback } from '@/components/docs/playback';
import { cursorScript, useActive } from './cursor-script';
import { flagStory, noFlags } from './flag-story';
import { flagsView, type OrdersState, orderFlags, orderStates, statesOfFlags } from './orders';
import { ButtonFace, OrdersSketch } from './orders-sketch';

const captions = flagStory.beats.map((beat) => beat.caption);

/** The beats in the order of the squares under the figure: the four states in the order of `orderStates`, then the others. */
const squares = flagStory.beats
  .map((beat, index) => ({ beat: index, states: statesOfFlags(beat.flags) }))
  .sort((a, b) => rank(a.states) - rank(b.states));

function rank(states: readonly OrdersState[]): number {
  const [state] = states;

  return states.length === 1 && state !== undefined ? orderStates.indexOf(state) : orderStates.length;
}

const stateSquares = squares.filter(({ states }) => states.length === 1);
const otherSquares = squares.filter(({ states }) => states.length > 1);

/** The time to read a caption before the next click starts, in ms. The click adds the travel of the cursor to it. */
const READ_MS = 2200;
const FADE_MS = 300;

/** Plays the story in a loop until the signal aborts. The last click goes back to no flags, so the loop has no break. */
async function play(stage: HTMLElement, cursor: HTMLElement, clock: Clock, setBeat: (beat: number) => void, signal: AbortSignal): Promise<void> {
  const { pause, find, boxOf, place, click, show } = cursorScript(stage, cursor, clock, signal);

  setBeat(0);
  await pause(FADE_MS);
  // The first place of the cursor: between the switches and the sketch, below the last switch.
  const switches = boxOf(find('[data-switches]'));
  place({ x: switches.x + switches.width + 20, y: switches.y + switches.height + 12 });
  show();
  await pause(FADE_MS + READ_MS);

  for (;;) {
    for (const [index, flag] of flagStory.toggles.entries()) {
      const beat = (index + 1) % captions.length;
      await click(find(`[data-flag="${flag}"]`), seeded(`flag-switches:${index}`), () => setBeat(beat));
      await pause(READ_MS);
    }
  }
}

function Square({ beat, current, other }: { beat: number; current: boolean; other: boolean }) {
  return (
    <span
      data-square={beat}
      data-current={current}
      className={cn(
        'size-3 rounded-[3px] border-[1.5px] transition-colors duration-200',
        other ? 'border-destructive/40' : 'border-(--input-hover)',
        current && (other ? 'border-destructive bg-destructive' : 'border-foreground bg-foreground'),
      )}
    />
  );
}

/** The flags of the `useState` version of the orders component. A cursor turns them on and off, and the sketch shows the page. */
export function FlagSwitches() {
  const figure = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0);
  const active = useActive(figure);
  const { clock, paused, toggle } = usePlayback();
  // A paused figure keeps its frame when it leaves the view. It does not start again from the first beat.
  const running = active || paused;
  const flags = flagStory.beats[beat]?.flags ?? noFlags;
  const view = flagsView(flags);
  const state = statesOfFlags(flags).length === 1;

  useEffect(() => {
    const stageElement = stage.current;
    const cursorElement = cursor.current;

    if (!running || !stageElement || !cursorElement) return;

    const controller = new AbortController();
    const { signal } = controller;

    play(stageElement, cursorElement, clock, setBeat, signal).catch((reason: Error) => {
      if (!signal.aborted) console.error(reason);
    });

    return () => {
      controller.abort();
      delete cursorElement.dataset.visible;
    };
  }, [running, clock]);

  return (
    <Figure
      ref={figure}
      aria-label={`Figure: ${flagStory.title}`}
      data-figure="flag-switches"
      data-beat={beat}
      data-beats={captions.length}
      data-active={active}
      className="relative p-6"
      footer={<BeatCaption captions={captions} beat={beat} />}
    >
      <PlaybackButton paused={paused} onToggle={toggle} />
      <div ref={stage} aria-hidden className="relative">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-center sm:gap-16">
          <div data-switches className="grid w-40 gap-3 sm:pt-2">
            {orderFlags.map((flag) => (
              <div key={flag} className="flex items-center justify-between">
                <code>{flag}</code>
                <span
                  data-flag={flag}
                  data-on={flags[flag]}
                  className={cn(
                    'relative h-5 w-[34px] rounded-full transition-[background-color,scale] duration-150 ease-out-strong data-pressed:scale-[0.96]',
                    flags[flag] ? 'bg-foreground' : 'bg-input',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 left-0.5 size-4 rounded-full shadow-sm transition-[translate,background-color] duration-150 ease-out-strong',
                      flags[flag] ? 'translate-x-3.5 bg-background' : 'bg-background dark:bg-foreground',
                    )}
                  />
                </span>
              </div>
            ))}
          </div>
          {/* The slot has the height of the tallest page, so the figure keeps its size when a part of the page shows or goes. */}
          <div className="h-[11em] text-[19px]">
            <OrdersSketch
              view={view}
              className={cn('text-[19px] transition-shadow duration-200', !state && 'ring-1 ring-destructive/40')}
              button={
                <span className="flex h-[1.6em] items-center justify-center rounded-[0.4em] bg-foreground text-[0.7em] font-medium text-background">
                  <ButtonFace busy={view.button === 'busy'} label={flags.error ? 'Retry' : 'Load'} />
                </span>
              }
            />
          </div>
        </div>
        <div className="-mx-6 mt-6 -mb-6 flex items-center justify-center gap-1.5 border-t px-6 py-4 text-xs text-muted-foreground">
          <span className="mr-1">States</span>
          {stateSquares.map((square) => (
            <Square key={square.beat} beat={square.beat} current={square.beat === beat} other={false} />
          ))}
          <span className="mx-2 h-3 w-px bg-border" />
          <span className="mr-1">Not states</span>
          {otherSquares.map((square) => (
            <Square key={square.beat} beat={square.beat} current={square.beat === beat} other />
          ))}
        </div>
        <DemoCursor ref={cursor} />
      </div>
    </Figure>
  );
}
