'use client';

import { KotickFigure } from 'kotick/figure';
import { OverlayDock } from '@/components/overlay-dock';
import { fixturesInEveryBuild } from '@/demo/checkout/xstate/fixtures';
import { checkoutMachine } from '@/demo/checkout/xstate/machine';
import { onboardingFixtures } from '@/demo/onboarding/xstate/fixtures';
import { onboardingMachine } from '@/demo/onboarding/xstate/machine';

/** The real panel of today, on the checkout machine of the docs, during a preview of payment.error. */
export function Today() {
  return (
    <OverlayDock
      inert
      className="absolute inset-0"
      overlay={(dock) => (
        <KotickFigure
          machines={[checkoutMachine, onboardingMachine]}
          fixtures={[...fixturesInEveryBuild, ...onboardingFixtures]}
          page={{ kind: 'machine', machineId: checkoutMachine.id, preview: { leaves: ['payment.error'] } }}
          position="bottom-right"
          portalTarget={dock}
        />
      )}
    />
  );
}
