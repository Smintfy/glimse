'use client';

import { GlimseFigure } from 'glimse/figure';
import type { FigurePage } from 'glimse/figure';
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AdapterSwitch, useAdapter, useInlineSwitch } from '@/components/docs/adapter-tabs';
import { BeatCaption } from '@/components/docs/beat-caption';
import { PlaybackButton } from '@/components/docs/playback';
import type { Adapter } from '@/content/adapters';
import { createClock } from './clock';
import { DemoCursor } from './cursor';
import { demos, machineIds, PANEL_SCALE } from './demos';
import type { DemoId } from './demos';
import { fadeThrough } from './fade-through';
import { createGate, inBand, play } from './player';
import { createPointer } from './pointer';
import { scenes } from './scenes';
import type { FigureStart } from './script';

/** The logical width of the stage: the docs column. */
const STAGE_WIDTH = 672;

/** The width of the app pane: the stage beside the 320 px panel and its 16 px margins, drawn at the scale of the panel. */
const APP_WIDTH = STAGE_WIDTH - (320 + 2 * 16) * PANEL_SCALE;

function toPage(start: FigureStart, adapter: Adapter): FigurePage {
  if (start === 'tile' || start === 'machines') {
    return { kind: start };
  }

  return { kind: 'machine', machineId: machineIds[start.machine][adapter], tab: start.tab };
}

/**
 * The lifecycle of a demo. `idle` has no scene yet, because the figure is far from the viewport.
 * `paused` holds the current frame, because the reader pressed pause. A demo starts playing, also with reduced motion.
 * The adapter and `run` are the key of the scene: a new one remounts the app and the figure, which is the only reset.
 * A switch to a different adapter starts a failed demo again from `idle`.
 */
type Lifecycle = { status: 'idle' } | { status: 'playing' | 'paused' | 'failed'; run: number };

type Action = { type: 'near' } | { type: 'remount' } | { type: 'fail' } | { type: 'switch' } | { type: 'pause' } | { type: 'play' };

function lifecycle(state: Lifecycle, action: Action): Lifecycle {
  switch (action.type) {
    case 'near':
      return state.status === 'idle' ? { status: 'playing', run: 0 } : state;
    case 'remount':
      return state.status === 'idle' ? state : { ...state, run: state.run + 1 };
    case 'fail':
      return state.status === 'idle' ? state : { status: 'failed', run: state.run };
    case 'switch':
      return state.status === 'failed' ? { status: 'idle' } : state;
    case 'pause':
      return state.status === 'playing' ? { status: 'paused', run: state.run } : state;
    case 'play':
      return state.status === 'paused' ? { status: 'playing', run: state.run } : state;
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
  const [clock] = useState(createClock);
  const mounted = state.status !== 'idle';
  const playing = state.status === 'playing';
  const run = state.status === 'idle' ? -1 : state.run;
  const runRef = useRef(run);
  useLayoutEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => gate.setWish(playing), [gate, playing]);
  useEffect(() => clock.setPaused(state.status === 'paused'), [clock, state.status]);

  // Mount the scene when the figure comes within one viewport of the screen.
  useEffect(() => {
    const element = figure.current;

    if (!element || mounted) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          dispatch({ type: 'near' });
        }
      },
      { rootMargin: '100% 0px' },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [mounted]);

  // The stage keeps its logical size, and a narrow column draws it smaller.
  useEffect(() => {
    const element = frame.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver(() => setScale(Math.min(1, element.clientWidth / STAGE_WIDTH)));
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const playable = mounted && state.status !== 'failed' && dock !== null;

  useEffect(() => {
    const figureElement = figure.current;
    const frameElement = frame.current;
    const stageElement = stage.current;
    const appElement = app.current;
    const cursorElement = cursor.current;

    if (!playable || !figureElement || !frameElement || !stageElement || !appElement || !cursorElement) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const panel = () => dock.querySelector('[data-glimse-root]')?.shadowRoot ?? null;

    const speed = () => {
      const value = Number(figureElement.dataset.speed);

      return Number.isFinite(value) && value > 0 ? value : 1;
    };

    const pointer = createPointer({
      stage: stageElement,
      app: appElement,
      cursor: cursorElement,
      panel,
      signal,
      clock,
      speed,
      motion: () => !reducedMotion(),
      hold: (element) => gate.wait(() => inBand(frameElement, element.getBoundingClientRect()), signal),
    });

    const wake = () => gate.wake();
    // The docs page scrolls an inner element, and a scroll event does not bubble, so the listener captures.
    document.addEventListener('scroll', wake, { capture: true, passive: true, signal });
    window.addEventListener('resize', wake, { passive: true, signal });
    document.addEventListener('visibilitychange', wake, { signal });
    const shown = new IntersectionObserver(wake, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    shown.observe(frameElement);
    signal.addEventListener('abort', () => shown.disconnect(), { once: true });

    // The stage fades out before the new scene mounts and fades in after it, so the reset of the app and the panel does not show.
    const remount = async (): Promise<void> => {
      await fadeThrough(
        stageElement,
        clock,
        signal,
        async () => {
          const old = panel();
          const next = runRef.current + 1;
          dispatch({ type: 'remount' });

          while (runRef.current < next || panel() === null || panel() === old) {
            await new Promise((resolve) => {
              setTimeout(resolve, 16);
            });

            if (signal.aborted) {
              throw signal.reason;
            }
          }
        },
        speed(),
      );
    };

    play({
      id,
      demo,
      pointer,
      gate,
      clock,
      signal,
      frame: frameElement,
      cursor: cursorElement,
      speed,
      remount,
      onBeat: setBeat,
      onLoop: () => setLoops((count) => count + 1),
      onError: setError,
      onFailed: () => dispatch({ type: 'fail' }),
    }).catch((playError: unknown) => {
      if (!signal.aborted) {
        // oxlint-disable-next-line no-console -- An error that ends the player shows in the console, where a developer looks for it.
        console.error(playError);
      }
    });

    return () => {
      controller.abort();
      // The cursor stays after a switch of the adapter, so the next player must not get it pressed or at the old place.
      delete cursorElement.dataset.pressed;
      delete cursorElement.dataset.visible;
    };
  }, [playable, dock, gate, clock, id, demo]);

  const { perAdapter, place: scenePlace, build } = scenes[demo.scene ?? 'checkout'];
  const place = demo.place ?? scenePlace;
  const scene = build(adapter);

  return (
    <figure
      ref={figure}
      aria-label={`Demo: ${demo.title}`}
      className="not-prose my-block-gap"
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
      <div ref={frame} className="relative overflow-hidden rounded-xl bg-card shadow-edge" style={{ height: demo.height * scale }}>
        {mounted && (
          <div
            ref={stage}
            className="absolute top-0 left-0 origin-top-left"
            style={{ width: STAGE_WIDTH, height: demo.height, transform: scale === 1 ? undefined : `scale(${scale})` }}
          >
            <div
              ref={app}
              inert
              aria-hidden
              className="absolute inset-y-0 overflow-hidden"
              style={{ left: place === 'right' ? STAGE_WIDTH - APP_WIDTH : 0, width: place === 'behind' ? STAGE_WIDTH : APP_WIDTH }}
            >
              {dock && (
                <GlimseFigure
                  key={`${adapter}:${run}`}
                  {...scene.figure}
                  page={toPage(demo.start, adapter)}
                  position="bottom-right"
                  portalTarget={dock}
                >
                  {scene.app}
                </GlimseFigure>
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
            <DemoCursor ref={cursor} data-demo="cursor" />
          </div>
        )}
        {mounted && state.status !== 'failed' && (
          <PlaybackButton paused={!playing} onToggle={() => dispatch({ type: playing ? 'pause' : 'play' })} />
        )}
      </div>
      {demo.captions !== false && <BeatCaption captions={demo.beats.map((entry) => entry.caption)} beat={beat} />}
    </figure>
  );
}
