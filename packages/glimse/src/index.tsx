'use client';

import type { ReactNode } from 'react';
import { Glimse as DevGlimse } from './components/glimse';
import type { GlimseProps } from './types';

export type { FixtureSet, FixturesInput, FixturesResult, Position, GlimseProps } from './types';

// Declared here, not through @types/node, so apps that typecheck this source without Node types still compile.
declare const process: { env: { NODE_ENV?: string } };

function ProductionGlimse(_props: GlimseProps): null {
  return null;
}

/**
 * Lists every state machine on the page and previews any of its states in place. Renders nothing in production
 * builds, and its fixtures loader is never called there.
 */
export const Glimse: (props: GlimseProps) => ReactNode =
  process.env.NODE_ENV !== 'production' ? DevGlimse : ProductionGlimse;
