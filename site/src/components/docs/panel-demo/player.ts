// Runs a panel demo: one async loop that a gate holds and an AbortSignal stops.

import type { Clock } from './clock';
import { MissingTargetError } from './pointer';
import type { Pointer } from './pointer';
import { describeStep } from './script';
import type { Demo, Step, Target } from './script';

/** Where the cursor fades in and out, as fractions of the stage. */
const REST = { x: 0.62, y: 0.42 };
const FADE_MS = 300;
const DEFAULT_HOLD_MS = 1800;

/** After this many failed loops in a row, the player stops. */
const MAX_FAILURES = 2;

/**
 * Holds the loop at a step boundary until the reader wants it to play, the tab is visible, and the next target shows.
 * The overlay scrolls a previewed row into view, which would scroll the docs page if the viewport cut the row.
 */
export function createGate() {
  const waiters = new Set<() => void>();
  let wish = false;

  function wake(): void {
    for (const waiter of Array.from(waiters)) {
      waiter();
    }
  }

  return {
    setWish(next: boolean): void {
      wish = next;
      wake();
    },
    wake,
    async wait(ready: () => boolean, signal: AbortSignal): Promise<void> {
      while (!(wish && document.visibilityState === 'visible' && ready())) {
        await new Promise<void>((resolve, reject) => {
          const done = () => {
            waiters.delete(done);
            signal.removeEventListener('abort', abort);
            resolve();
          };

          const abort = () => {
            waiters.delete(done);
            reject(signal.reason);
          };

          waiters.add(done);
          signal.addEventListener('abort', abort, { once: true });
        });
      }
    },
  };
}

export type Gate = ReturnType<typeof createGate>;

export interface PlayerHost {
  id: string;
  demo: Demo;
  pointer: Pointer;
  gate: Gate;
  clock: Clock;
  signal: AbortSignal;
  frame: HTMLElement;
  cursor: HTMLElement;
  speed(): number;
  /** Mounts a new scene, and resolves when its overlay is in the DOM. */
  remount(): Promise<void>;
  onBeat(index: number): void;
  onLoop(): void;
  onError(message: string | undefined): void;
  onFailed(): void;
}

class StepError extends Error {}

function targetOf(step: Step): Target | undefined {
  switch (step.do) {
    case 'move':
      return step.to;
    case 'click':
    case 'choose':
      return step.on;
    case 'point':
    case 'pick':
      return step.at;
    case 'drag':
      return step.from;
    case 'wait':
      return undefined;
  }
}

/** True when the box lies inside the part of the frame that the viewport shows. */
export function inBand(frame: HTMLElement, box: DOMRect): boolean {
  const shown = frame.getBoundingClientRect();
  const top = Math.max(0, shown.top);
  const bottom = Math.min(window.innerHeight, shown.bottom);

  return box.top >= top - 1 && box.bottom <= bottom + 1;
}

function inside(outer: DOMRect, box: DOMRect): boolean {
  return box.top >= outer.top - 1 && box.bottom <= outer.bottom + 1 && box.left >= outer.left - 1 && box.right <= outer.right + 1;
}

function frameShows(frame: HTMLElement): boolean {
  const shown = frame.getBoundingClientRect();

  return shown.bottom > 0 && shown.top < window.innerHeight;
}

async function runLoop(host: PlayerHost): Promise<void> {
  const { demo, pointer, gate, signal, frame, cursor } = host;
  const pause = (ms: number) => host.clock.sleep(ms / host.speed(), signal);

  await gate.wait(() => frameShows(frame), signal);

  for (const [index, step] of (demo.setup ?? []).entries()) {
    try {
      await pointer.apply(step);
    } catch (error) {
      if (signal.aborted) {
        throw error;
      }

      throw new StepError(`setup, step ${index + 1} (${describeStep(step)}): ${String(error)}`);
    }
  }

  host.onBeat(0);
  pointer.rest(REST);
  cursor.dataset.visible = '';
  await pause(FADE_MS + 200);

  for (const [beatIndex, beat] of demo.beats.entries()) {
    host.onBeat(beatIndex);

    for (const [stepIndex, step] of beat.steps.entries()) {
      try {
        const target = targetOf(step);

        if (target) {
          const { box } = await pointer.resolve(target);

          // The gate would wait forever for a target that a scroll area of the panel hides.
          if (!inside(frame.getBoundingClientRect(), box)) {
            throw new MissingTargetError('The target is outside the frame');
          }

          await gate.wait(() => {
            const element = pointer.find(target);

            return element !== null && inBand(frame, element.getBoundingClientRect());
          }, signal);
        } else {
          await gate.wait(() => frameShows(frame), signal);
        }

        await pointer.run(step, `${host.id}:${beatIndex}:${stepIndex}`);
      } catch (error) {
        if (signal.aborted) {
          throw error;
        }

        throw new StepError(`beat ${beatIndex + 1}, step ${stepIndex + 1} (${describeStep(step)}): ${String(error)}`);
      }
    }

    await pause(beat.hold ?? DEFAULT_HOLD_MS);
  }

  pointer.unhover();
  delete cursor.dataset.visible;
  await pause(FADE_MS + 200);
}

/** Plays the demo in a loop until the signal aborts, or until two loops in a row fail. */
export async function play(host: PlayerHost): Promise<void> {
  let failures = 0;

  for (;;) {
    try {
      await runLoop(host);
      failures = 0;
      host.onError(undefined);
      host.onLoop();
    } catch (error) {
      if (host.signal.aborted) {
        return;
      }

      if (!(error instanceof StepError || error instanceof MissingTargetError)) {
        throw error;
      }

      const message = `[panel-demo] ${host.id}: ${error.message}`;
      // oxlint-disable-next-line no-console -- A failed step also logs its message, so a browser check of the docs sees it in the console.
      console.error(message);
      host.onError(message);
      failures++;
      delete host.cursor.dataset.visible;
      host.pointer.unhover();

      if (failures >= MAX_FAILURES) {
        await host.remount();
        host.onBeat(0);
        host.onFailed();

        return;
      }
    }

    await host.remount();
  }
}
