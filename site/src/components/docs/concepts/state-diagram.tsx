'use client';

import { useEffect, useRef, useState } from 'react';
import { BeatCaption } from '@/components/docs/beat-caption';
import { Figure } from '@/components/docs/figure';
import type { Clock } from '@/components/docs/panel-demo/clock';
import { DemoCursor } from '@/components/docs/panel-demo/cursor';
import { seeded } from '@/components/docs/panel-demo/motion';
import type { Point } from '@/components/docs/panel-demo/motion';
import { PlaybackButton, usePlayback } from '@/components/docs/playback';
import { cursorScript, reducedMotion, useActive } from './cursor-script';
import { orderStates, stateViews, transitions } from './orders';
import type { OrdersEvent, OrdersState } from './orders';
import { ButtonFace, OrdersSketch } from './orders-sketch';
import { stateStory } from './state-story';

type Note =
  | { kind: 'start' }
  | { kind: 'moved'; event: OrdersEvent; from: OrdersState; to: OrdersState }
  | { kind: 'ignored'; event: OrdersEvent; state: OrdersState };

/** What the figure shows in a beat: the state of the machine, and what the last event did. */
type Frame = { state: OrdersState; note: Note };

function next({ state }: Frame, event: OrdersEvent): Frame {
  const to = transitions[state][event];

  if (to === undefined) {
    return { state, note: { kind: 'ignored', event, state } };
  }

  return { state: to, note: { kind: 'moved', event, from: state, to } };
}

const [, ...cued] = stateStory.beats;

const start: Frame = { state: 'idle', note: { kind: 'start' } };

/** The frame of each beat, from the events of the story and the rules of the machine. */
function framesOfStory(): Array<Frame> {
  const list = [start];
  let frame = start;

  for (const { cue } of cued) {
    frame = next(frame, cue.event);
    list.push(frame);
  }

  return list;
}

const frames: ReadonlyArray<Frame> = framesOfStory();

const captions = stateStory.beats.map((beat) => beat.caption);

/** The label of the button in each state. `loading` shows a spinner, and `success` has no button. */
const labels: Partial<Record<OrdersState, string>> = { idle: 'Load', failure: 'Retry' };

type Box = { x: number; y: number };

/** All nodes have one size, and both arrows of the top row have one length, so `loading` and `failure` are on the center line. */
const boxWidth = 72;
const boxHeight = 28;
const gap = 72;
const head = 5;

const column = (index: number) => index * (boxWidth + gap);
const rowY = boxHeight / 2;
const bottomY = boxHeight + 44;

const nodes: Record<OrdersState, Box> = {
  idle: { x: column(0), y: 0 },
  loading: { x: column(1), y: 0 },
  success: { x: column(2), y: 0 },
  failure: { x: column(1), y: bottomY },
};

const diagramWidth = column(2) + boxWidth;
const diagramHeight = bottomY + boxHeight;

/** An arrow of the diagram. An event label is mono. A label that tells what the request does is sans. */
type Edge = {
  from: OrdersState;
  event: OrdersEvent;
  start: Point;
  end: Point;
  label: { text: string; font: 'mono' | 'sans'; x: number; y: number; anchor: 'start' | 'middle' | 'end' };
};

/** The labels of the top row sit above the boxes, so the view box reaches up to them. */
const labelY = rowY - 15;
const labelTop = labelY - 8;
const center = column(1) + boxWidth / 2;
const downX = center - 10;
const upX = center + 10;
const middleY = (boxHeight + bottomY) / 2;

/** A top-row arrow from the node in column `index` to the next one. */
const across = (index: number) => ({
  start: { x: column(index) + boxWidth, y: rowY },
  end: { x: column(index + 1), y: rowY },
});

const edges: ReadonlyArray<Edge> = [
  {
    from: 'idle',
    event: 'LOAD',
    ...across(0),
    label: { text: 'LOAD', font: 'mono', x: column(1) - gap / 2, y: labelY, anchor: 'middle' },
  },
  {
    from: 'loading',
    event: 'DONE',
    ...across(1),
    label: { text: 'succeeds', font: 'sans', x: column(2) - gap / 2, y: labelY, anchor: 'middle' },
  },
  {
    from: 'loading',
    event: 'FAIL',
    start: { x: downX, y: boxHeight },
    end: { x: downX, y: bottomY },
    label: { text: 'fails', font: 'sans', x: downX - 12, y: middleY, anchor: 'end' },
  },
  {
    from: 'failure',
    event: 'RETRY',
    start: { x: upX, y: bottomY },
    end: { x: upX, y: boxHeight },
    label: { text: 'RETRY', font: 'mono', x: upX + 12, y: middleY, anchor: 'start' },
  },
];

const fade = 'transition-[stroke,fill,opacity,stroke-width] duration-200 ease-out-strong';

/**
 * The curve of `--ease-in-out-strong` in site.css, for the dot that moves along an arrow.
 * WAAPI cannot read a Tailwind token, so the curve is here again.
 */
const EASE_IN_OUT_STRONG = 'cubic-bezier(0.77, 0, 0.175, 1)';
const EASE_OUT_STRONG = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** The SVG scales with the column, so a narrow column gets a larger font to keep the text readable. */
const text = 'text-[12px] sm:text-[11px]';

/** How far a node moves to each side when it shakes, in px. */
const shakeDistance = 3;

/** The line starts this far inside its node, under the opaque fill, so a shake of the node never shows a gap. */
const tuck = shakeDistance + 1;

function Arrow({ edge, lit }: { edge: Edge; lit: boolean }) {
  const { start, end, label } = edge;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const ux = (end.x - start.x) / length;
  const uy = (end.y - start.y) / length;
  const baseX = end.x - ux * head;
  const baseY = end.y - uy * head;
  const half = head / 2;
  const color = lit ? 'var(--foreground)' : 'var(--muted-foreground)';

  return (
    <g data-edge={`${edge.from}.${edge.event}`} data-lit={lit} className={fade} style={{ opacity: lit ? 1 : 0.5 }}>
      <line x1={start.x - ux * tuck} y1={start.y - uy * tuck} x2={baseX} y2={baseY} strokeWidth={1.25} className={fade} style={{ stroke: color }} />
      <polygon
        points={`${end.x},${end.y} ${baseX - uy * half},${baseY + ux * half} ${baseX + uy * half},${baseY - ux * half}`}
        className={fade}
        style={{ fill: color }}
      />
      <text
        x={label.x}
        y={label.y}
        textAnchor={label.anchor}
        dominantBaseline="central"
        className={`${fade} ${text} ${label.font === 'mono' ? 'font-mono' : 'font-sans'}`}
        style={{ fill: color }}
      >
        {label.text}
      </text>
    </g>
  );
}

const shake: Array<Keyframe> = [0, -shakeDistance, shakeDistance, -2, 0].map((x) => ({ transform: `translateX(${x}px)` }));

/** The time to read a caption before the next cue starts, in ms. A click cue adds the travel of the cursor to it. */
const READ_MS = 2400;
const FADE_MS = 300;

/** The time that `success` shows after the cursor leaves the place of the button, before the story starts again. */
const END_MS = 2200;

/** Plays the story in a loop until the signal aborts. The cursor clicks the button of the sketch, and the request ends by itself. */
async function play(stage: HTMLElement, cursor: HTMLElement, clock: Clock, setBeat: (beat: number) => void, signal: AbortSignal): Promise<void> {
  const { pause, find, boxOf, place, travel, click, show, hide } = cursorScript(stage, cursor, clock, signal);

  /** The place of the cursor between the clicks: to the right of the sketch, below its middle. */
  function rest(): Point {
    const sketch = boxOf(find('[data-sketch]'));

    return { x: sketch.x + sketch.width + 40, y: sketch.y + sketch.height * 0.7 };
  }

  for (;;) {
    setBeat(0);
    await pause(FADE_MS);
    place(rest());
    show();
    await pause(FADE_MS + READ_MS);

    for (const [index, { cue }] of cued.entries()) {
      const beat = index + 1;

      if (cue.by === 'click') {
        await click(find('[data-part="button"]'), seeded(`state-diagram:${beat}`), () => setBeat(beat));
      } else {
        setBeat(beat);
      }

      await pause(READ_MS);
    }

    await travel(rest(), 40, seeded('state-diagram:leave'));
    await pause(END_MS);
    hide();
    await pause(FADE_MS);
  }
}

/** The orders component above its machine. A cursor clicks the button, and the diagram shows which events each state accepts. */
export function StateDiagram() {
  const figure = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const nodeRefs = useRef<Partial<Record<OrdersState, SVGGElement | null>>>({});
  const [beat, setBeat] = useState(0);
  const active = useActive(figure);
  const { clock, paused, toggle } = usePlayback();
  // A paused figure keeps its frame when it leaves the view. It does not start again from the first beat.
  const running = active || paused;
  const { state, note } = frames[beat] ?? start;
  const view = stateViews[state];
  // The diagram keeps the old state while the dot moves along the arrow, and goes to the new state when the dot arrives.
  // The sketch shows the new state at once, as the app does.
  const [arrived, setArrived] = useState(beat);
  const diagramState = note.kind === 'moved' && arrived !== beat ? note.from : state;

  useEffect(() => {
    const stageElement = stage.current;
    const cursorElement = cursor.current;

    if (!running || !stageElement || !cursorElement) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    play(stageElement, cursorElement, clock, setBeat, signal).catch((error: unknown) => {
      if (!signal.aborted) {
        // oxlint-disable-next-line no-console -- An error that ends the player shows in the console, where a developer looks for it.
        console.error(error);
      }
    });

    return () => {
      controller.abort();
      delete cursorElement.dataset.visible;
    };
  }, [running, clock]);

  // An ignored event shakes its node. An event that the state accepts sends a dot along its arrow.
  // The clock tracks both animations, so a pause freezes them.
  useEffect(() => {
    if (note.kind === 'start') {
      return;
    }

    if (reducedMotion()) {
      // oxlint-disable-next-line react/set-state-in-effect -- With reduced motion the dot arrives at once, with no travel to wait for.
      setArrived(beat);

      return;
    }

    if (note.kind === 'ignored') {
      // A shake goes from side to side, so it keeps the soft ease-out. A strong curve would put the first swings in one frame.
      const shaking = nodeRefs.current[note.state]?.animate(shake, { duration: 280, easing: 'ease-out' });

      if (shaking) {
        clock.track(shaking);
      }

      return;
    }

    const edge = edges.find((candidate) => candidate.from === note.from && candidate.event === note.event);

    const element = dot.current;

    if (edge === undefined || !element) {
      setArrived(beat);

      return;
    }

    const { start, end } = edge;
    const at = (point: { x: number; y: number }) => `translate(${point.x}px, ${point.y}px)`;

    const travel = element.animate(
      [
        { transform: at(start), opacity: 1 },
        { transform: at(end), opacity: 1 },
      ],
      { duration: 320, easing: EASE_IN_OUT_STRONG, fill: 'forwards' },
    );

    clock.track(travel);
    // A canceled travel rejects. The next beat then starts its own travel.
    travel.finished.then(
      () => {
        setArrived(beat);

        // The dot fades out on the node while the ring of the node fades in.
        const out = element.animate(
          [
            { transform: at(end), opacity: 1 },
            { transform: at(end), opacity: 0 },
          ],
          { duration: 150, easing: EASE_OUT_STRONG },
        );

        travel.cancel();
        clock.track(out);
      },
      () => {},
    );

    return () => travel.cancel();
  }, [note, clock, beat]);

  return (
    <Figure
      ref={figure}
      aria-label={`Figure: ${stateStory.title}`}
      data-figure="state-diagram"
      data-beat={beat}
      data-beats={captions.length}
      data-active={active}
      className="relative p-6"
      footer={<BeatCaption captions={captions} beat={beat} />}
    >
      <PlaybackButton paused={paused} onToggle={toggle} />
      <div ref={stage} aria-hidden className="relative flex flex-col items-center gap-8">
        <OrdersSketch
          view={view}
          className="h-[6.65em]"
          button={
            <span
              data-part="button"
              className="flex h-[1.6em] items-center justify-center rounded-[0.4em] bg-foreground text-[0.7em] font-normal text-background transition-[scale,background-color] duration-100 ease-out-strong data-pressed:scale-[0.96] data-pressed:bg-foreground/80"
            >
              <ButtonFace busy={view.button === 'busy'} label={labels[state] ?? ''} />
            </span>
          }
        />
        <svg
          viewBox={`-1 ${labelTop} ${diagramWidth + 2} ${diagramHeight + 1 - labelTop}`}
          className="block w-full min-w-0 overflow-visible"
          style={{ maxWidth: diagramWidth + 2 }}
        >
          {edges.map((edge) => (
            <Arrow key={`${edge.from}.${edge.event}`} edge={edge} lit={edge.from === diagramState} />
          ))}
          {orderStates.map((name) => {
            const { x, y } = nodes[name];
            const current = name === diagramState;

            return (
              <g
                key={name}
                ref={(element) => {
                  nodeRefs.current[name] = element;
                }}
                data-node={name}
                data-current={current}
              >
                {/* The fill of the card under the translucent fill, so the node hides the lines that start under it. */}
                <rect x={x} y={y} width={boxWidth} height={boxHeight} rx={6} style={{ fill: 'var(--card)' }} />
                <rect
                  x={x}
                  y={y}
                  width={boxWidth}
                  height={boxHeight}
                  rx={6}
                  className={fade}
                  style={{
                    fill: 'var(--accent)',
                    stroke: current ? 'var(--foreground)' : 'transparent',
                    strokeWidth: 1.5,
                  }}
                />
                <text
                  x={x + boxWidth / 2}
                  y={y + boxHeight / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`${fade} ${text} font-mono`}
                  style={{ fill: current ? 'var(--foreground)' : 'var(--muted-foreground)' }}
                >
                  {name}
                </text>
              </g>
            );
          })}
          <circle ref={dot} r={2} style={{ fill: 'var(--foreground)', opacity: 0 }} />
        </svg>
        <DemoCursor ref={cursor} />
      </div>
    </Figure>
  );
}
