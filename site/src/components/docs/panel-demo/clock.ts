type Sleeper = { due: number; timer?: ReturnType<typeof setTimeout>; fire: () => void };

/**
 * The time of a demo. It stops while the reader pauses the demo, so a pause freezes the demo in the middle of a move,
 * and play continues from the same frame.
 */
export function createClock() {
  let paused = false;
  /** The time of the clock when it last started to run, in ms. */
  let base = 0;
  /** The `performance.now()` when the clock last started to run. */
  let since = performance.now();
  const sleepers = new Set<Sleeper>();
  const animations = new Set<Animation>();

  const now = () => (paused ? base : base + performance.now() - since);

  return {
    now,

    setPaused(next: boolean): void {
      if (next === paused) {
        return;
      }

      if (next) {
        base = now();
        paused = true;

        for (const sleeper of sleepers) {
          clearTimeout(sleeper.timer);
        }

        for (const animation of animations) {
          animation.pause();
        }

        return;
      }

      since = performance.now();
      paused = false;

      for (const sleeper of sleepers) {
        sleeper.timer = setTimeout(sleeper.fire, sleeper.due - now());
      }

      for (const animation of animations) {
        animation.play();
      }
    },

    /** Resolves after `ms` of clock time. It rejects when the signal aborts. */
    sleep(ms: number, signal: AbortSignal): Promise<void> {
      return new Promise((resolve, reject) => {
        if (signal.aborted) {
          reject(signal.reason);

          return;
        }

        const sleeper: Sleeper = {
          due: now() + ms,
          fire: () => {
            sleepers.delete(sleeper);
            signal.removeEventListener('abort', abort);
            resolve();
          },
        };

        const abort = () => {
          clearTimeout(sleeper.timer);
          sleepers.delete(sleeper);
          reject(signal.reason);
        };

        sleepers.add(sleeper);

        if (!paused) {
          sleeper.timer = setTimeout(sleeper.fire, ms);
        }

        signal.addEventListener('abort', abort, { once: true });
      });
    },

    /** Pauses the animation with the clock until it finishes or is canceled. */
    track(animation: Animation): void {
      animations.add(animation);

      if (paused) {
        animation.pause();
      }

      const forget = () => animations.delete(animation);
      animation.finished.then(forget, forget);
    },
  };
}

export type Clock = ReturnType<typeof createClock>;
