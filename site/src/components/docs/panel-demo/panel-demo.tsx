'use client';

import type { FixtureSet } from 'kotick';
import { type FigurePage, figureReducer, KotickFigure, type KotickFigureProps } from 'kotick/figure';
import { Pause, Play } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AdapterSwitch, useAdapter, useInlineSwitch } from '@/components/docs/adapter-tabs';
import { Button } from '@/components/ui/button';
import type { Adapter } from '@/content/adapters';
import { Checkout as ReducerCheckout } from '@/demo/checkout/reducer/checkout';
import { checkoutReducerFixtures } from '@/demo/checkout/reducer/fixtures';
import { Checkout as XStateCheckout } from '@/demo/checkout/xstate/checkout';
import { fixturesInEveryBuild } from '@/demo/checkout/xstate/fixtures';
import { onboardingReducerFixtures } from '@/demo/onboarding/reducer/fixtures';
import { initialOnboarding, onboardingReducerMachine } from '@/demo/onboarding/reducer/machine';
import { onboardingFixtures } from '@/demo/onboarding/xstate/fixtures';
import { onboardingMachine } from '@/demo/onboarding/xstate/machine';
import { type DemoId, demos, machineIds } from './demos';
import { createGate, play } from './player';
import { createPointer } from './pointer';
import type { Demo, FigureStart } from './script';

/** The logical width of the stage: the docs column. */
const STAGE_WIDTH = 672;

/** The width of the app pane, beside the 320 px panel and its 16 px margins. */
const APP_WIDTH = STAGE_WIDTH - 320 - 2 * 16;
const APP_ZOOM = 0.9;

/** The set without the fixtures of these leaves, so that the panel shows states with no data. */
function withoutFixtures(set: FixtureSet, leaves: readonly string[]): FixtureSet {
  return { ...set, states: Object.fromEntries(Object.entries(set.states).filter(([leaf]) => !leaves.includes(leaf))) };
}

const apps: Record<Adapter, () => ReactNode> = { reducer: ReducerCheckout, xstate: XStateCheckout };

/** The fixtures of the checkout app, and the onboarding machine, which has no app, so the figure owns it. */
const scenes: Record<Adapter, { fixtures: FixtureSet[]; onboarding: Pick<KotickFigureProps, 'machines' | 'reducers' | 'fixtures'> }> = {
  reducer: {
    fixtures: [withoutFixtures(checkoutReducerFixtures, ['success'])],
    onboarding: { reducers: [figureReducer(onboardingReducerMachine, initialOnboarding)], fixtures: [onboardingReducerFixtures] },
  },
  xstate: {
    fixtures: fixturesInEveryBuild.map((set) => withoutFixtures(set, ['shipping.express', 'shipping.pickup'])),
    onboarding: { machines: [onboardingMachine], fixtures: onboardingFixtures },
  },
};

function toPage(start: FigureStart, adapter: Adapter): FigurePage {
  if (start === 'tile' || start === 'machines') return { kind: start };

  return { kind: 'machine', machineId: machineIds[start.machine][adapter], tab: start.tab };
}

/**
 * The lifecycle of a demo. `idle` has no scene yet, because the figure is far from the viewport.
 * `run` is the key of the scene: a new one remounts the app and the figure, which is the only reset.
 */
type Lifecycle =
  | { status: 'idle'; wish: boolean | undefined }
  | { status: 'playing' | 'paused'; run: number }
  | { status: 'failed'; run: number };

type Action = { type: 'near'; motion: boolean } | { type: 'toggle' } | { type: 'remount' } | { type: 'fail' };

function lifecycle(state: Lifecycle, action: Action): Lifecycle {
  switch (action.type) {
    case 'near':
      return state.status === 'idle' ? { status: (state.wish ?? action.motion) ? 'playing' : 'paused', run: 0 } : state;
    case 'toggle':
      if (state.status === 'idle') return { status: 'idle', wish: !state.wish };

      if (state.status === 'failed') return { status: 'playing', run: state.run + 1 };

      return { status: state.status === 'playing' ? 'paused' : 'playing', run: state.run };
    case 'remount':
      return state.status === 'idle' ? state : { ...state, run: state.run + 1 };
    case 'fail':
      return state.status === 'idle' ? state : { status: 'failed', run: state.run };
  }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A looped demo: a cursor operates the real panel beside the checkout app. */
export function PanelDemo({ id }: { id: DemoId }) {
  const [adapter] = useAdapter();
  // The player starts again when the demo object changes, so a render of the page must not make a new one.
  const demo = useMemo(() => demos[id](adapter), [id, adapter]);

  // A new adapter is a new scene and a new player.
  return <PanelDemoOf key={adapter} id={id} adapter={adapter} demo={demo} />;
}

function PanelDemoOf({ id, adapter, demo }: { id: DemoId; adapter: Adapter; demo: Demo }) {
  const inline = useInlineSwitch();
  const [state, dispatch] = useReducer(lifecycle, { status: 'idle', wish: undefined });
  const [beat, setBeat] = useState(0);
  const [loops, setLoops] = useState(0);
  const [error, setError] = useState<string>();
  const [scale, setScale] = useState(1);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [gate] = useState(createGate);
  const mounted = state.status !== 'idle';
  const wish = state.status === 'playing' || (state.status === 'idle' && state.wish === true);
  const run = state.status === 'idle' ? -1 : state.run;
  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => gate.setWish(wish), [gate, wish]);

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
    const panel = () => dock.querySelector('[data-kotick-root]')?.shadowRoot ?? null;

    const speed = () => {
      const value = Number(figureElement.dataset.speed);

      return Number.isFinite(value) && value > 0 ? value : 1;
    };

    const pointer = createPointer({
      stage: stage.current!,
      app: app.current!,
      cursor: cursor.current!,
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

    async function remount(): Promise<void> {
      const old = panel();
      const next = runRef.current + 1;
      dispatch({ type: 'remount' });

      while (runRef.current < next || panel() === null || panel() === old) {
        await new Promise((resolve) => setTimeout(resolve, 16));

        if (signal.aborted) throw signal.reason;
      }
    }

    play({
      id,
      demo,
      pointer,
      gate,
      signal,
      frame: frame.current!,
      cursor: cursor.current!,
      speed,
      remount,
      onBeat: setBeat,
      onLoop: () => setLoops((count) => count + 1),
      onError: setError,
      onFailed: () => dispatch({ type: 'fail' }),
    }).catch((reason: Error) => {
      if (!signal.aborted) console.error(reason);
    });

    return () => controller.abort();
  }, [playable, dock, gate, id, demo]);

  const App = apps[adapter];
  const scene = demo.machines === 'checkout+onboarding' ? scenes[adapter].onboarding : undefined;
  const fixtures = [...scenes[adapter].fixtures, ...(scene?.fixtures ?? [])];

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
      {inline && (
        <div className="mb-2 flex justify-end">
          <AdapterSwitch />
        </div>
      )}
      <div ref={frame} className="relative overflow-hidden rounded-2xl bg-card shadow-edge" style={{ height: demo.height * scale }}>
        {mounted && (
          <div
            ref={stage}
            className="absolute top-0 left-0 origin-top-left"
            style={{ width: STAGE_WIDTH, height: demo.height, transform: scale === 1 ? undefined : `scale(${scale})` }}
          >
            {/* The zoom fits the tallest checkout screen in the stage, with no change to the shared screens. */}
            <div
              ref={app}
              inert
              aria-hidden
              className="absolute inset-y-0 left-0 overflow-hidden px-6 pt-8"
              style={{ width: APP_WIDTH / APP_ZOOM, zoom: APP_ZOOM }}
            >
              {dock && (
                <KotickFigure
                  key={run}
                  {...scene}
                  fixtures={fixtures}
                  page={toPage(demo.start, adapter)}
                  position="bottom-right"
                  portalTarget={dock}
                >
                  <App />
                </KotickFigure>
              )}
            </div>
            <div ref={setDock} inert aria-hidden className="absolute inset-0 [contain:layout]" />
            <div ref={cursor} aria-hidden className="group pointer-events-none absolute top-0 left-0 z-10">
              <svg
                viewBox="0 0 20 24"
                width="20"
                height="24"
                className="-mt-0.5 -ml-[3px] opacity-0 drop-shadow-sm transition-[opacity,scale] duration-150 group-data-pressed:scale-90 group-data-visible:opacity-100"
              >
                <path
                  d="M3 2 L3 19 L7.5 14.8 L10.4 21.4 L13.3 20.1 L10.5 13.6 L16.4 13.6 Z"
                  fill="#0a0a0a"
                  stroke="#fff"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-start gap-3">
        {/* The height of the longest caption: three lines in a narrow column, two lines in the full column. */}
        <p aria-hidden className="m-0 min-h-12 flex-1 text-xs text-muted-foreground sm:min-h-8">
          {demo.beats[beat]?.caption}
        </p>
        <div aria-hidden className="flex shrink-0 gap-1 pt-1.5">
          {demo.beats.map((_beat, index) => (
            // The beats of a demo never change order, and two beats can have one caption.
            <span key={index} className={`size-1.5 rounded-full ${index === beat ? 'bg-foreground' : 'bg-muted-foreground/30'}`} />
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mt-1 shrink-0 text-muted-foreground"
          aria-label={wish ? 'Pause the demo' : 'Play the demo'}
          onClick={() => dispatch({ type: 'toggle' })}
        >
          {wish ? <Pause /> : <Play />}
        </Button>
      </div>
      <ol className="sr-only">
        {demo.beats.map((entry) => (
          <li key={entry.caption}>{entry.caption}</li>
        ))}
      </ol>
    </figure>
  );
}
