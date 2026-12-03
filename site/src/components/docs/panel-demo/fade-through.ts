import type { Clock } from './clock';

/**
 * The curve of `--ease-out-strong` in site.css.
 * WAAPI cannot read a Tailwind token, so the curve is here again.
 */
const EASE_OUT_STRONG = 'cubic-bezier(0.23, 1, 0.32, 1)';
const OUT_MS = 200;
const IN_MS = 350;

const shown: Keyframe = { opacity: 1 };
const hidden: Keyframe = { opacity: 0 };

/**
 * Fades the element out, runs `change`, and fades the element in, so a reset under the element does not show.
 * The clock tracks the two fades, so a pause freezes them.
 * At the end, and when the signal aborts, the fades are canceled, so no fill stays and the element never stays invisible.
 * With reduced motion, it only runs `change`.
 */
export async function fadeThrough(
  element: Element,
  clock: Clock,
  signal: AbortSignal,
  change: () => void | Promise<void>,
  speed = 1,
): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await change();

    return;
  }

  signal.throwIfAborted();
  const fades: Array<Animation> = [];

  const cancel = () => {
    for (const fade of fades) {
      fade.cancel();
    }
  };

  async function fade(keyframes: Array<Keyframe>, ms: number): Promise<void> {
    const animation = element.animate(keyframes, { duration: ms / speed, easing: EASE_OUT_STRONG, fill: 'forwards' });
    fades.push(animation);
    clock.track(animation);

    try {
      await animation.finished;
    } catch (error) {
      // A canceled fade rejects with an AbortError of its own, so the caller gets the reason of the signal.
      signal.throwIfAborted();
      throw error;
    }
  }

  signal.addEventListener('abort', cancel, { once: true });

  try {
    await fade([shown, hidden], OUT_MS);
    await change();
    signal.throwIfAborted();
    await fade([hidden, shown], IN_MS);
  } finally {
    signal.removeEventListener('abort', cancel);
    cancel();
  }
}
