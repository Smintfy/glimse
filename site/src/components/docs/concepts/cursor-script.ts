import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { dwell, landing, plan } from '@/components/docs/panel-demo/motion';
import type { Point, Random, Rect } from '@/components/docs/panel-demo/motion';
import type { Clock } from '@/components/docs/panel-demo/clock';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PRESS_MS = 120;

/**
 * The moves of the demo cursor of a figure that plays by itself. All points are in the px of the stage.
 * Each wait runs on the clock and rejects when the signal aborts. With reduced motion, the cursor jumps to each target.
 */
export function cursorScript(stage: HTMLElement, cursor: HTMLElement, clock: Clock, signal: AbortSignal) {
  const motion = !reducedMotion();
  const pause = (ms: number) => clock.sleep(ms, signal);
  let at: Point = { x: 0, y: 0 };

  function find(selector: string): HTMLElement {
    const element = stage.querySelector<HTMLElement>(selector);

    if (!element) {
      throw new Error(`[cursor-script] No ${selector} in the figure`);
    }

    return element;
  }

  /** The box of an element in the px of the stage. */
  function boxOf(element: Element): Rect {
    const outer = stage.getBoundingClientRect();
    const box = element.getBoundingClientRect();

    return { x: box.x - outer.x, y: box.y - outer.y, width: box.width, height: box.height };
  }

  function place(point: Point): void {
    at = point;
    cursor.style.transform = `translate(${point.x}px, ${point.y}px)`;
  }

  async function travel(to: Point, size: number, random: Random): Promise<void> {
    const { duration, at: pointAt } = plan(at, to, size, random);

    if (!motion || duration === 0) {
      place(to);

      return;
    }

    // One keyframe for each frame of a 60 Hz screen. The plan has the speed in it, so the easing is linear.
    const count = Math.ceil(duration / 16);

    const keyframes = Array.from({ length: count + 1 }, (_, index) => {
      const point = pointAt(index / count);

      return { transform: `translate(${point.x}px, ${point.y}px)` };
    });

    const animation = cursor.animate(keyframes, { duration, easing: 'linear', fill: 'forwards' });
    clock.track(animation);
    const cancel = () => animation.cancel();
    signal.addEventListener('abort', cancel, { once: true });

    try {
      await animation.finished;
    } finally {
      signal.removeEventListener('abort', cancel);
    }

    place(to);
    animation.cancel();
  }

  /** Moves to the element and presses it. `onPress` runs during the press, while both have `data-pressed`. */
  async function click(element: HTMLElement, random: Random, onPress: () => void): Promise<void> {
    const box = boxOf(element);
    await travel(landing(box, random), Math.min(box.width, box.height), random);
    await pause(dwell(random));
    element.dataset.pressed = '';
    cursor.dataset.pressed = '';

    try {
      await pause(PRESS_MS);
      onPress();
    } finally {
      delete element.dataset.pressed;
      delete cursor.dataset.pressed;
    }
  }

  return {
    pause,
    find,
    boxOf,
    place,
    travel,
    click,
    show: () => {
      cursor.dataset.visible = '';
    },
    hide: () => {
      delete cursor.dataset.visible;
    },
  };
}

/**
 * Plays while half of the figure is in view and the document is visible. It stops when the figure leaves the view,
 * and starts again from the first beat when the figure comes back.
 */
export function useActive(target: RefObject<HTMLElement | null>): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = target.current;

    if (!element) {
      return;
    }

    let near = false;
    const update = () => setActive(near && document.visibilityState === 'visible');

    // The root is the viewport, so the observer also sees the scroll of the inner element of the docs page.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) {
          return;
        }

        if (entry.intersectionRatio >= 0.5) {
          near = true;
        } else if (!entry.isIntersecting) {
          near = false;
        }

        update();
      },
      { threshold: [0, 0.5] },
    );

    observer.observe(element);
    document.addEventListener('visibilitychange', update);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [target]);

  return active;
}
