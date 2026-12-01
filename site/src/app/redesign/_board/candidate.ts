import type { ComponentType } from 'react';
import type { LineupEntry } from '@/app/redesign/_board/lineup';
import type { CandidateProps } from '@/app/redesign/_board/scene';

/** One value of the design, such as a color, a font size or a duration. */
export interface Token {
  name: string;
  value: string;
  use: string;
}

export interface Spec {
  /** Each value is a CSS color. */
  colors: Token[];
  type: Token[];
  /** Sizes, radii, borders and shadows. */
  form: Token[];
  motion: Token[];
}

export interface Candidate {
  entry: LineupEntry;
  /** The idea, in one paragraph. */
  pitch: string;
  /** What it changes from the panel of today. */
  changes: string[];
  /** What it costs. */
  costs: string[];
  /** The least width of a specimen stage, in px. */
  stageWidth: number;
  /** The least width of a stage that holds only the launcher. Set it when the launcher is wider than a bubble. */
  launcherStageWidth?: number;
  /** The launcher and the panel. */
  Overlay: ComponentType<CandidateProps>;
  /** The small parts, each in all of its states. */
  Parts: ComponentType;
  /** The page of the candidate has a section with the scenes of `stress.ts`, which try to break its layout. */
  stress?: boolean;
  spec: Spec;
}
