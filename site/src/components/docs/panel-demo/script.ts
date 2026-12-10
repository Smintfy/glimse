// The vocabulary of a panel demo. A demo is data, and one player runs every demo.

/** An element of the scene. `panel` looks in the shadow root of the overlay, `app` looks in the app. */
export type Target = {
  in: 'panel' | 'app';
  selector: string;
  /** The text of the element, for a control that has no attribute to select it by. */
  text?: string;
};

/** A point of the stage, as fractions of its width and height. */
export type StagePoint = { x: number; y: number };

export type Step =
  /** Travel to the target, then hover it. */
  | { do: 'move'; to: Target }
  /** Travel to the target, press it, then click it. */
  | { do: 'click'; on: Target }
  /** Travel to `at`, then send a pointermove to `through` with the coordinates of `at`. */
  | { do: 'point'; at: Target; through: Target }
  /** As `point`, then send a click to `through` with the coordinates of `at`. */
  | { do: 'pick'; at: Target; through: Target }
  /** A native select: travel, press, set the option by its value or its position, and send `change`. */
  | { do: 'choose'; on: Target; option: { value: string } | { index: number } }
  | { do: 'drag'; from: Target; to: StagePoint }
  | { do: 'wait'; ms: number };

/** The steps of one part of a demo. `hold` is the rest after the last step, in ms. */
export type Beat = { steps: ReadonlyArray<Step>; hold?: number; caption?: never };

/** A beat with the caption that the figure shows during its steps. */
export type CaptionedBeat = Omit<Beat, 'caption'> & { caption: string };

/** The app and the machines of a stage. */
export type SceneId = 'checkout' | 'checkout+onboarding' | 'dashboard' | 'uploads';

export type MachineTab = 'states' | 'context' | 'events';

/** The page of the overlay when a loop starts. */
export type FigureStart = 'tile' | 'machines' | { machine: 'checkout'; tab?: MachineTab };

export type Demo = {
  /** The accessible name of the figure is "Demo: <title>". */
  title: string;
  /** The logical height of the stage in px. The tallest state of the script must fit. */
  height: number;
  start: FigureStart;
  /** The default is `checkout`. */
  scene?: SceneId;
  /**
   * The place of the app on the stage. The default is the place of the scene.
   * `right` puts the app at the right of the stage, so a pick has room to open the panel on the left of the component.
   */
  place?: 'beside' | 'behind' | 'right';
  /** Steps that run before the scene shows, with no cursor travel and no waits. */
  setup?: ReadonlyArray<Step>;
} & ({ captions?: true; beats: ReadonlyArray<CaptionedBeat> } | { captions: false; beats: ReadonlyArray<Beat> });

export const panel = (selector: string): Target => ({ in: 'panel', selector });

export const app = (selector: string): Target => ({ in: 'app', selector });

/** A short name of a step for an error message. */
export function describeStep(step: Step): string {
  switch (step.do) {
    case 'move':
      return `move to ${describeTarget(step.to)}`;
    case 'click':
      return `click ${describeTarget(step.on)}`;
    case 'choose':
      return `choose ${'value' in step.option ? `"${step.option.value}"` : `option ${step.option.index + 1}`} in ${describeTarget(step.on)}`;
    case 'point':
    case 'pick':
      return `${step.do} at ${describeTarget(step.at)}`;
    case 'drag':
      return `drag ${describeTarget(step.from)}`;
    case 'wait':
      return `wait ${step.ms} ms`;
  }
}

export function describeTarget(target: Target): string {
  return `${target.in} ${target.selector}${target.text === undefined ? '' : ` "${target.text}"`}`;
}
