'use client';

import type { FixtureSet } from 'kotick';
import { type FigurePage, figureReducer, KotickFigure, type KotickFigureProps } from 'kotick/figure';
import { AdapterSwitch, useAdapter, useInlineSwitch } from '@/components/docs/adapter-tabs';
import { OverlayDock } from '@/components/overlay-dock';
import type { Adapter } from '@/content/adapters';
import { checkoutReducerFixtures } from '@/demo/checkout/reducer/fixtures';
import { checkoutReducerMachine, initialCheckout } from '@/demo/checkout/reducer/machine';
import { fixturesInEveryBuild } from '@/demo/checkout/xstate/fixtures';
import { checkoutMachine } from '@/demo/checkout/xstate/machine';
import { onboardingReducerFixtures } from '@/demo/onboarding/reducer/fixtures';
import { initialOnboarding, onboardingReducerMachine } from '@/demo/onboarding/reducer/machine';
import { onboardingFixtures } from '@/demo/onboarding/xstate/fixtures';
import { onboardingMachine } from '@/demo/onboarding/xstate/machine';

/** The machine id of each demo, for each adapter. */
const demos = {
  checkout: { reducer: checkoutReducerMachine.id, xstate: checkoutMachine.id },
  onboarding: { reducer: onboardingReducerMachine.id, xstate: onboardingMachine.id },
} satisfies Record<string, Record<Adapter, string>>;

type MachineTab = Extract<FigurePage, { kind: 'machine' }>['tab'];

type PanelFigureProps =
  | { page: 'machines' | 'settings'; panelHeight: number; caption: string }
  | ({ page: 'machine'; demo: keyof typeof demos; tab?: MachineTab } & Record<`${Adapter}Preview` | `${Adapter}Caption`, string>);

type Scene = Pick<KotickFigureProps, 'machines' | 'reducers' | 'fixtures'>;

/** The set without the fixtures of these leaves, so that the figure shows states with no data. */
function withoutFixtures(set: FixtureSet, leaves: readonly string[]): FixtureSet {
  return { ...set, states: Object.fromEntries(Object.entries(set.states).filter(([leaf]) => !leaves.includes(leaf))) };
}

const scenes: Record<Adapter, Scene> = {
  reducer: {
    reducers: [figureReducer(checkoutReducerMachine, initialCheckout), figureReducer(onboardingReducerMachine, initialOnboarding)],
    fixtures: [withoutFixtures(checkoutReducerFixtures, ['success']), onboardingReducerFixtures],
  },
  xstate: {
    machines: [checkoutMachine, onboardingMachine],
    fixtures: [
      ...fixturesInEveryBuild.map((set) => withoutFixtures(set, ['shipping.express', 'shipping.pickup'])),
      ...onboardingFixtures,
    ],
  },
};

/** The page and the caption of the figure, and the machines of the adapter when the page shows machines. */
interface Figure {
  page: FigurePage;
  caption: string;
  scene?: Scene;
}

function toFigure(props: PanelFigureProps, adapter: Adapter): Figure {
  switch (props.page) {
    case 'settings':
      return { page: { kind: 'settings' }, caption: props.caption };
    case 'machines':
      return { page: { kind: 'machines' }, caption: props.caption, scene: scenes[adapter] };
    case 'machine':
      return {
        page: {
          kind: 'machine',
          machineId: demos[props.demo][adapter],
          tab: props.tab,
          preview: { leaves: [props[`${adapter}Preview` as const]] },
        },
        caption: props[`${adapter}Caption` as const],
        scene: scenes[adapter],
      };
  }
}

/** The sizes of the overlay in px, from `packages/kotick/styles.css`. A machine page has one height. */
const overlay = { margin: 16, toolbar: 40, gap: 8, panelWidth: 320, machinePage: 380 };

export function PanelFigure(props: PanelFigureProps) {
  const [adapter] = useAdapter();
  const inline = useInlineSwitch();
  const { page, caption, scene } = toFigure(props, adapter);
  const panelHeight = props.page === 'machine' ? overlay.machinePage : props.panelHeight;

  return (
    <figure className="my-6">
      {scene && inline && (
        <div className="mb-2 flex justify-end">
          <AdapterSwitch />
        </div>
      )}
      <div
        className="relative overflow-hidden rounded-2xl bg-card shadow-edge"
        style={{ height: 2 * overlay.margin + overlay.toolbar + overlay.gap + panelHeight }}
      >
        {/* The dock has the size of the frame. So the overlay, which stays in its dock, gets smaller in a frame that is too small, and the frame cuts nothing. */}
        <OverlayDock
          inert
          className="absolute inset-y-0 left-1/2 max-w-full -translate-x-1/2"
          style={{ width: overlay.panelWidth + 2 * overlay.margin }}
          overlay={(dock) => (
            <KotickFigure
              key={`${scene ? adapter : ''} ${JSON.stringify(page)}`}
              {...scene}
              page={page}
              position="top-left"
              portalTarget={dock}
            />
          )}
        />
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}
