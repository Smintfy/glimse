'use client';

import { cn } from 'cn';
import { type ReactNode, useEffect, useReducer, useRef } from 'react';
import { Figure } from '@/components/docs/figure';
import { Button } from '@/components/ui/button';
import { type OrdersEvent, type OrdersState, orderStates, stateViews, transitions } from './orders';
import { OrdersSketch, Spinner } from './orders-sketch';

type Note =
  | { kind: 'start' }
  | { kind: 'moved'; event: OrdersEvent; from: OrdersState; to: OrdersState }
  | { kind: 'ignored'; event: OrdersEvent; state: OrdersState };

/** `requests` counts the finished requests. The first request fails, and each request after it succeeds. */
type Diagram = { state: OrdersState; note: Note; requests: number };

type Action = { type: 'send'; event: OrdersEvent } | { type: 'reset' };

const initial: Diagram = { state: 'idle', note: { kind: 'start' }, requests: 0 };

function reduce(diagram: Diagram, action: Action): Diagram {
  if (action.type === 'reset') return initial;

  const { state } = diagram;
  const next = transitions[state][action.event];

  if (next === undefined) return { ...diagram, note: { kind: 'ignored', event: action.event, state } };

  return {
    state: next,
    note: { kind: 'moved', event: action.event, from: state, to: next },
    requests: diagram.requests + (state === 'loading' ? 1 : 0),
  };
}

const requestTime = 1600;

/** The button of the component in each state: the event that a click sends, and its label. */
const buttons: Record<OrdersState, { event: OrdersEvent; label: string } | undefined> = {
  idle: { event: 'LOAD', label: 'Load' },
  loading: { event: 'LOAD', label: 'Loading' },
  failure: { event: 'RETRY', label: 'Retry' },
  success: undefined,
};

type Point = readonly [x: number, y: number];

type Box = { x: number; y: number; width: number };

const boxHeight = 40;
const head = 7;

const nodes: Record<OrdersState, Box> = {
  idle: { x: 4, y: 8, width: 84 },
  loading: { x: 156, y: 8, width: 100 },
  success: { x: 340, y: 8, width: 100 },
  failure: { x: 156, y: 128, width: 100 },
};

/** An arrow of the diagram. An event label is mono. A label that tells what the request does is sans. */
type Edge = {
  from: OrdersState;
  event: OrdersEvent;
  start: Point;
  end: Point;
  label: { text: string; font: 'mono' | 'sans'; x: number; y: number; anchor: 'start' | 'middle' | 'end' };
};

const rowY = 28;
const downX = 192;
const upX = 220;
const middleY = 88;

const edges: readonly Edge[] = [
  {
    from: 'idle',
    event: 'LOAD',
    start: [88, rowY],
    end: [156, rowY],
    label: { text: 'LOAD', font: 'mono', x: 122, y: rowY - 14, anchor: 'middle' },
  },
  {
    from: 'loading',
    event: 'DONE',
    start: [256, rowY],
    end: [340, rowY],
    label: { text: 'succeeds', font: 'sans', x: 298, y: rowY - 14, anchor: 'middle' },
  },
  {
    from: 'loading',
    event: 'FAIL',
    start: [downX, 48],
    end: [downX, 128],
    label: { text: 'fails', font: 'sans', x: downX - 10, y: middleY, anchor: 'end' },
  },
  {
    from: 'failure',
    event: 'RETRY',
    start: [upX, 128],
    end: [upX, 48],
    label: { text: 'RETRY', font: 'mono', x: upX + 10, y: middleY, anchor: 'start' },
  },
];

const fade = 'transition-[stroke,fill,opacity,stroke-width,transform] duration-200 ease-out';

/** The label of the current node moves this far to the right, so the dot of the node does not touch it. */
const dotShift = 5;

function Arrow({ edge, lit }: { edge: Edge; lit: boolean }) {
  const [x1, y1] = edge.start;
  const [x2, y2] = edge.end;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const baseX = x2 - ux * head;
  const baseY = y2 - uy * head;
  const half = head / 2;
  const color = lit ? 'var(--foreground)' : 'var(--muted-foreground)';
  const { label } = edge;

  return (
    <g data-edge={`${edge.from}.${edge.event}`} data-lit={lit} className={fade} style={{ opacity: lit ? 1 : 0.5 }}>
      <line x1={x1} y1={y1} x2={baseX} y2={baseY} strokeWidth={1.25} className={fade} style={{ stroke: color }} />
      <polygon
        points={`${x2},${y2} ${baseX - uy * half},${baseY + ux * half} ${baseX + uy * half},${baseY - ux * half}`}
        className={fade}
        style={{ fill: color }}
      />
      <text
        x={label.x}
        y={label.y}
        textAnchor={label.anchor}
        dominantBaseline="central"
        className={`${fade} text-[15px] sm:text-[13px] ${label.font === 'mono' ? 'font-mono' : 'font-sans'}`}
        style={{ fill: color }}
      >
        {label.text}
      </text>
    </g>
  );
}

const shake: Keyframe[] = [0, -3, 3, -2, 0].map((x) => ({ transform: `translateX(${x}px)` }));

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function noteText(note: Note): ReactNode {
  switch (note.kind) {
    case 'start':
      return (
        <>
          The machine is in <code>idle</code>. Click <strong className="font-medium text-foreground">Load</strong>.
        </>
      );
    case 'ignored':
      return (
        <>
          <code>{note.state}</code> does not accept <code>{note.event}</code>. The machine ignores the event.
        </>
      );
    case 'moved':
      return movedText[note.event](note);
  }
}

const goesTo = (to: OrdersState) => (
  <>
    The machine goes to <code>{to}</code>.
  </>
);

const accepted = ({ from, event, to }: Extract<Note, { kind: 'moved' }>) => (
  <>
    <code>{from}</code> accepts <code>{event}</code>. {goesTo(to)}
  </>
);

const movedText: Record<OrdersEvent, (note: Extract<Note, { kind: 'moved' }>) => ReactNode> = {
  LOAD: (note) => (
    <>
      {accepted(note)} Click the button again while the request runs.
    </>
  ),
  RETRY: accepted,
  FAIL: ({ to }) => <>The request fails. {goesTo(to)}</>,
  DONE: ({ to }) => <>The request succeeds. {goesTo(to)}</>,
};

/** The longest note reserves the height of the note line at each width, so the figure keeps one height. */
const longestNote: Note = { kind: 'moved', event: 'LOAD', from: 'idle', to: 'loading' };

/** The orders component beside its machine. The reader clicks the button and sees which events each state accepts. */
export function StateDiagram({ caption }: { caption: string }) {
  const [{ state, note, requests }, dispatch] = useReducer(reduce, initial);
  const nodeRefs = useRef<Partial<Record<OrdersState, SVGGElement | null>>>({});
  const dotRef = useRef<SVGCircleElement>(null);
  const button = buttons[state];
  const view = stateViews[state];

  // The request is the effect of `loading`. The cleanup stops it when the machine leaves `loading` or the reader resets.
  useEffect(() => {
    if (state !== 'loading') return;

    const timer = setTimeout(() => dispatch({ type: 'send', event: requests === 0 ? 'FAIL' : 'DONE' }), requestTime);

    return () => clearTimeout(timer);
  }, [state, requests]);

  // The reducer makes a new note for each event, so an ignored event that repeats shakes the node again.
  useEffect(() => {
    if (note.kind === 'start' || reducedMotion()) return;

    if (note.kind === 'ignored') {
      nodeRefs.current[note.state]?.animate(shake, { duration: 280, easing: 'ease-out' });

      return;
    }

    const edge = edges.find((candidate) => candidate.from === note.from && candidate.event === note.event);

    if (edge === undefined) return;

    const [x1, y1] = edge.start;
    const [x2, y2] = edge.end;

    dotRef.current?.animate(
      [
        { transform: `translate(${x1}px, ${y1}px)`, opacity: 1 },
        { transform: `translate(${x2}px, ${y2}px)`, opacity: 1, offset: 0.85 },
        { transform: `translate(${x2}px, ${y2}px)`, opacity: 0 },
      ],
      { duration: 350, easing: 'ease-in-out' },
    );
  }, [note]);

  return (
    <Figure caption={caption} className="grid gap-5 p-6">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
        <div className="grid shrink-0 justify-items-center gap-2">
          <OrdersSketch
            view={view}
            className="h-[6.65em]"
            button={
              button && (
                <button
                  type="button"
                  data-part="button"
                  aria-label={view.button === 'busy' ? button.label : undefined}
                  aria-busy={view.button === 'busy'}
                  onClick={() => dispatch({ type: 'send', event: button.event })}
                  className="flex h-[1.6em] cursor-pointer items-center justify-center rounded-[0.4em] bg-foreground text-[0.7em] font-medium text-background transition-colors duration-150 ease-out hover:bg-foreground/85"
                >
                  {view.button === 'busy' ? <Spinner /> : button.label}
                </button>
              )
            }
          />
          <Button
            variant="ghost"
            size="xs"
            onClick={() => dispatch({ type: 'reset' })}
            className={cn('text-muted-foreground', note.kind === 'start' && 'invisible')}
          >
            Start again
          </Button>
        </div>
        <svg viewBox="0 0 444 176" className="block w-full max-w-[444px] min-w-0 overflow-visible" aria-hidden>
          {edges.map((edge) => (
            <Arrow key={`${edge.from}.${edge.event}`} edge={edge} lit={edge.from === state} />
          ))}
          {orderStates.map((name) => {
            const { x, y, width } = nodes[name];
            const current = name === state;

            return (
              <g
                key={name}
                ref={(element) => {
                  nodeRefs.current[name] = element;
                }}
                data-node={name}
                data-current={current}
              >
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={boxHeight}
                  rx={8}
                  className={fade}
                  style={{
                    fill: 'var(--background)',
                    stroke: current ? 'var(--foreground)' : 'var(--input)',
                    strokeWidth: current ? 1.5 : 1,
                  }}
                />
                <circle cx={x + 13} cy={y + boxHeight / 2} r={3} className={fade} style={{ fill: 'var(--foreground)', opacity: current ? 1 : 0 }} />
                <text
                  x={x + width / 2}
                  y={y + boxHeight / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`${fade} font-mono text-[15px] sm:text-[13px]`}
                  style={{
                    fill: current ? 'var(--foreground)' : 'var(--muted-foreground)',
                    transform: current ? `translateX(${dotShift}px)` : undefined,
                  }}
                >
                  {name}
                </text>
              </g>
            );
          })}
          <circle ref={dotRef} r={3} style={{ fill: 'var(--foreground)', opacity: 0 }} />
        </svg>
      </div>
      <div className="grid text-center text-xs/5 text-muted-foreground">
        <p aria-live="polite" data-note={note.kind} className="col-start-1 row-start-1 m-0">
          {noteText(note)}
        </p>
        <p aria-hidden className="invisible col-start-1 row-start-1 m-0">
          {noteText(longestNote)}
        </p>
      </div>
    </Figure>
  );
}
