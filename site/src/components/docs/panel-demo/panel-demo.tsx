'use client';

import { type FigurePage, KotickFigure } from 'kotick/figure';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AdapterSwitch, useAdapter, useInlineSwitch } from '@/components/docs/adapter-tabs';
import type { Adapter } from '@/content/adapters';
import { Crossfade } from './crossfade';
import { type DemoId, demos, machineIds, PANEL_SCALE } from './demos';
import { createGate, play } from './player';
import { createPointer, sleep } from './pointer';
import { scenes } from './scenes';
import type { FigureStart } from './script';

/** The logical width of the stage: the docs column. */
const STAGE_WIDTH = 672;

/** The width of the app pane: the stage beside the 320 px panel and its 16 px margins, drawn at the scale of the panel. */
const APP_WIDTH = STAGE_WIDTH - (320 + 2 * 16) * PANEL_SCALE;

/**
 * The time that the stage takes to fade out before a new scene mounts.
 * The stage class `data-reset:duration-200` is the same time.
 */
const RESET_MS = 200;

function toPage(start: FigureStart, adapter: Adapter): FigurePage {
  if (start === 'tile' || start === 'machines') return { kind: start };

  return { kind: 'machine', machineId: machineIds[start.machine][adapter], tab: start.tab };
}

/**
 * The lifecycle of a demo. `idle` has no scene yet, because the figure is far from the viewport.
 * `paused` shows the first frame and does not play, because the reader asks for reduced motion.
 * The adapter and `run` are the key of the scene: a new one remounts the app and the figure, which is the only reset.
 * A switch to a different adapter starts a failed demo again from `idle`.
 */
type Lifecycle = { status: 'idle' } | { status: 'playing' | 'paused' | 'failed'; run: number };

type Action = { type: 'near'; motion: boolean } | { type: 'remount' } | { type: 'fail' } | { type: 'switch' };

function lifecycle(state: Lifecycle, action: Action): Lifecycle {
  switch (action.type) {
    case 'near':
      return state.status === 'idle' ? { status: action.motion ? 'playing' : 'paused', run: 0 } : state;
    case 'remount':
      return state.status === 'idle' ? state : { ...state, run: state.run + 1 };
    case 'fail':
      return state.status === 'idle' ? state : { status: 'failed', run: state.run };
    case 'switch':
      return state.status === 'failed' ? { status: 'idle' } : state;
  }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A looped demo: a cursor operates the real panel beside a sketch of the checkout app. */
export function PanelDemo({ id }: { id: DemoId }) {
  const [adapter] = useAdapter();
  // The player starts again when the demo object changes, so a render of the page must not make a new one.
  const demo = useMemo(() => demos[id](adapter), [id, adapter]);
  const inline = useInlineSwitch();
  const [state, dispatch] = useReducer(lifecycle, { status: 'idle' });
  const [beat, setBeat] = useState(0);
  const [loops, setLoops] = useState(0);
  const [error, setError] = useState<string>();
  const [sceneAdapter, setSceneAdapter] = useState(adapter);

  // A new adapter is a new scene in the same stage. A remount of the whole demo would show an empty frame until the
  // intersection observer reports again, and a narrow column would show the stage at full size for that frame.
  if (sceneAdapter !== adapter) {
    setSceneAdapter(adapter);
    setBeat(0);
    setLoops(0);
    setError(undefined);
    dispatch({ type: 'switch' });
  }

  const [scale, setScale] = useState(1);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [gate] = useState(createGate);
  const mounted = state.status !== 'idle';
  const playing = state.status === 'playing';
  const run = state.status === 'idle' ? -1 : state.run;
  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => gate.setWish(playing), [gate, playing]);

  // Mount the scene when the figure comes within one viewport of the screen.
  useEffect(() => {
    const element = figure.current;

    if (!element || mounted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) dispatch({ type: 'near', motion: !reducedMotion() });
      },
      { rootMargin: '100% 0px' },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [mounted]);

  // The stage keeps its logical size, and a narrow column draws it smaller.
  useEffect(() => {
    const element = frame.current;

    if (!element) return;
    const observer = new ResizeObserver(() => setScale(Math.min(1, element.clientWidth / STAGE_WIDTH)));
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const playable = mounted && state.status !== 'failed' && dock !== null;

  useEffect(() => {
    if (!playable) return;
    const controller = new AbortController();
    const { signal } = controller;
    const figureElement = figure.current!;
    const stageElement = stage.current!;
    const cursorElement = cursor.current!;
    const panel = () => dock.querySelector('[data-kotick-root]')?.shadowRoot ?? null;

    const speed = () => {
      const value = Number(figureElement.dataset.speed);

      return Number.isFinite(value) && value > 0 ? value : 1;
    };

    const pointer = createPointer({
      stage: stageElement,
      app: app.current!,
      cursor: cursorElement,
      panel,
      signal,
      speed,
      motion: () => !reducedMotion(),
    });

    const wake = () => gate.wake();
    // The docs page scrolls an inner element, and a scroll event does not bubble, so the listener captures.
    document.addEventListener('scroll', wake, { capture: true, passive: true, signal });
    window.addEventListener('resize', wake, { passive: true, signal });
    document.addEventListener('visibilitychange', wake, { signal });
    const shown = new IntersectionObserver(wake, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    shown.observe(frame.current!);
    signal.addEventListener('abort', () => shown.disconnect(), { once: true });

    // The stage fades out before the new scene mounts and fades in after it, so the reset of the app and the panel does not show.
    async function remount(): Promise<void> {
      const old = panel();
      const next = runRef.current + 1;
      stageElement.dataset.reset = '';
      await sleep(RESET_MS / speed(), signal);
      dispatch({ type: 'remount' });

      while (runRef.current < next || panel() === null || panel() === old) {
        await new Promise((resolve) => setTimeout(resolve, 16));

        if (signal.aborted) throw signal.reason;
      }

      delete stageElement.dataset.reset;
    }

    play({
      id,
      demo,
      pointer,
      gate,
      signal,
      frame: frame.current!,
      cursor: cursorElement,
      speed,
      remount,
      onBeat: setBeat,
      onLoop: () => setLoops((count) => count + 1),
      onError: setError,
      onFailed: () => dispatch({ type: 'fail' }),
    }).catch((reason: Error) => {
      if (!signal.aborted) console.error(reason);
    });

    return () => {
      controller.abort();
      // The cursor stays after a switch of the adapter, so the next player must not get it pressed or at the old place.
      delete cursorElement.dataset.pressed;
      delete cursorElement.dataset.visible;
      // A switch can stop a reset before its end, and the stage must not stay invisible.
      delete stageElement.dataset.reset;
    };
  }, [playable, dock, gate, id, demo]);

  const { perAdapter, place, build } = scenes[demo.scene ?? 'checkout'];
  const scene = build(adapter);

  return (
    <figure
      ref={figure}
      aria-label={`Demo: ${demo.title}`}
      className="not-prose my-6"
      data-panel-demo={id}
      data-status={state.status}
      data-beat={beat}
      data-beats={demo.beats.length}
      data-loops={loops}
      data-error={error}
    >
      {inline && perAdapter && (
        <div className="mb-2 flex justify-end">
          <AdapterSwitch />
        </div>
      )}
      <div ref={frame} className="relative overflow-hidden rounded-2xl bg-card shadow-edge" style={{ height: demo.height * scale }}>
        {mounted && (
          <div
            ref={stage}
            className="absolute top-0 left-0 origin-top-left transition-[opacity,filter] duration-350 ease-out-strong data-reset:opacity-0 data-reset:blur-[2px] data-reset:duration-200"
            style={{ width: STAGE_WIDTH, height: demo.height, transform: scale === 1 ? undefined : `scale(${scale})` }}
          >
            <div ref={app} inert aria-hidden className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: place === 'behind' ? STAGE_WIDTH : APP_WIDTH }}>
              {dock && (
                <KotickFigure
                  key={`${adapter}:${run}`}
                  {...scene.figure}
                  page={toPage(demo.start, adapter)}
                  position="bottom-right"
                  portalTarget={dock}
                >
                  {scene.app}
                </KotickFigure>
              )}
            </div>
            {/* The dock covers the stage at the scale of the panel, so the overlay keeps the layout of a real page. */}
            <div
              ref={setDock}
              inert
              aria-hidden
              className="absolute top-0 left-0 origin-top-left [contain:layout]"
              style={{ width: STAGE_WIDTH / PANEL_SCALE, height: demo.height / PANEL_SCALE, transform: `scale(${PANEL_SCALE})` }}
            />
            {/* The pointer moves the outer element. The span shows and hides the cursor, and the svg makes the press. */}
            {/* The margins of the svg put the tip at the origin of the outer element, so each scale keeps the tip in place. */}
            {/* The span is a flow root, because the top margin of the svg would otherwise move the span 2 px up from the tip. */}
            <div ref={cursor} aria-hidden data-demo="cursor" className="group pointer-events-none absolute top-0 left-0 z-10">
              <span className="flow-root origin-top-left scale-90 opacity-0 transition-[opacity,scale] duration-150 ease-out-strong group-data-visible:scale-100 group-data-visible:opacity-100 group-data-visible:duration-250">
                <svg
                  viewBox="0 0 20 24"
                  width="20"
                  height="24"
                  className="-mt-0.5 -ml-[3px] origin-[3px_2px] drop-shadow-sm transition-[scale] duration-150 ease-out-strong group-data-pressed:scale-90"
                >
                  <path
                    d="M3 2 L3 19 L7.5 14.8 L10.4 21.4 L13.3 20.1 L10.5 13.6 L16.4 13.6 Z"
                    fill="#0a0a0a"
                    stroke="#fff"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>
        )}
      </div>
      {demo.captions !== false && (
        <>
          <div className="mt-3 flex items-start gap-3">
            <Caption text={demo.beats[beat]?.caption} />
            <div aria-hidden className="flex shrink-0 gap-1 pt-1.5">
              {demo.beats.map((_beat, index) => (
                // The beats of a demo never change order, and two beats can have one caption.
                // The pill changes its width and not its scale, because a scale changes the shape of the round ends.
                <span
                  key={index}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-250 ease-in-out-strong motion-reduce:transition-none ${index === beat ? 'w-4 bg-foreground' : 'w-1.5 bg-muted-foreground/30'}`}
                />
              ))}
            </div>
          </div>
          <ol className="sr-only">
            {demo.beats.map((entry) => (
              <li key={entry.caption}>{entry.caption}</li>
            ))}
          </ol>
        </>
      )}
    </figure>
  );
}

/**
 * The caption of the current beat, with a crossfade to the next caption.
 * Two beats with one caption do not crossfade.
 */
function Caption({ text }: { text: string | undefined }) {
  return (
    // The height of the longest caption: three lines in a narrow column, two lines in the full column.
    <Crossfade
      aria-hidden
      value={text}
      keyOf={(caption) => caption ?? ''}
      className="min-h-12 flex-1 text-xs text-muted-foreground sm:min-h-8"
    >
      {(caption) => caption}
    </Crossfade>
  );
}
