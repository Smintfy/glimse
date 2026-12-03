'use client';

import type { FixtureSet } from 'glimse';
import { figureReducer } from 'glimse/figure';
import type { GlimseFigureProps } from 'glimse/figure';
import type { ReactNode } from 'react';
import type { Adapter } from '@/content/adapters';
import { checkoutReducerFixtures } from '@/demo/checkout/reducer/fixtures';
import { fixturesInEveryBuild } from '@/demo/checkout/xstate/fixtures';
import { onboardingReducerFixtures } from '@/demo/onboarding/reducer/fixtures';
import { initialOnboarding, onboardingReducerMachine } from '@/demo/onboarding/reducer/machine';
import { onboardingFixtures } from '@/demo/onboarding/xstate/fixtures';
import { onboardingMachine } from '@/demo/onboarding/xstate/machine';
import { DashboardApp } from './dashboard-app';
import { dashboardFixtures } from './dashboard-machines';
import type { SceneId } from './script';
import { SkeletonApp } from './skeleton-app';
import { uploadFixtures } from './upload-machine';
import { UploadsApp } from './uploads-app';

/** The app of a stage, and the machines and fixtures that the figure owns. */
export interface Scene {
  app: ReactNode;
  figure: Pick<GlimseFigureProps, 'machines' | 'reducers' | 'fixtures' | 'pick'>;
}

/** The set without the fixtures of these leaves, so that the panel shows states with no data. */
function withoutFixtures(set: FixtureSet, leaves: ReadonlyArray<string>): FixtureSet {
  return { ...set, states: Object.fromEntries(Object.entries(set.states).filter(([leaf]) => !leaves.includes(leaf))) };
}

const checkoutFixtures: Record<Adapter, Array<FixtureSet>> = {
  reducer: [withoutFixtures(checkoutReducerFixtures, ['success'])],
  xstate: fixturesInEveryBuild.map((set) => withoutFixtures(set, ['shipping.express', 'shipping.pickup'])),
};

/** The onboarding machine has no app, so the figure owns it. */
const onboarding: Record<Adapter, Scene['figure']> = {
  reducer: { reducers: [figureReducer(onboardingReducerMachine, initialOnboarding)], fixtures: [onboardingReducerFixtures] },
  xstate: { machines: [onboardingMachine], fixtures: onboardingFixtures },
};

/**
 * `perAdapter` is false for a scene that is the same for each adapter. Its figure shows no adapter menu.
 * `place` is the place of the app on the stage: `beside` the panel, or `behind` it. A demo can also put it at the `right`.
 * An app behind the panel fills the stage, and the panel covers a part of it, as on a real page.
 */
export const scenes: Record<SceneId, { perAdapter: boolean; place: 'beside' | 'behind'; build: (adapter: Adapter) => Scene }> = {
  checkout: {
    perAdapter: true,
    place: 'beside',
    build: (adapter) => ({ app: <SkeletonApp adapter={adapter} />, figure: { fixtures: checkoutFixtures[adapter] } }),
  },
  'checkout+onboarding': {
    perAdapter: true,
    place: 'beside',
    build: (adapter) => ({
      app: <SkeletonApp adapter={adapter} />,
      figure: { ...onboarding[adapter], fixtures: [...checkoutFixtures[adapter], ...(onboarding[adapter].fixtures ?? [])] },
    }),
  },
  dashboard: {
    perAdapter: false,
    place: 'behind',
    // The picked Invite button owns a dialog at the center of the stage, and a panel beside the button covers it.
    build: () => ({ app: <DashboardApp />, figure: { fixtures: dashboardFixtures, pick: 'toolbar' } }),
  },
  uploads: {
    perAdapter: false,
    place: 'beside',
    build: () => ({ app: <UploadsApp />, figure: { fixtures: uploadFixtures } }),
  },
};
