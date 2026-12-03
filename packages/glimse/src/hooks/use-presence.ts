import { useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';

/**
 * Keeps an element in the page for its exit transition. `closing` is true during that time, and the element is inert.
 * Give `ref` to the element. The element goes when its own transitions end, so the CSS sets the time of the exit.
 * `shown` is what the element shows, and undefined while the element is out of the page.
 * During the exit, `shown` stays the value from the start of the exit, so a closing element never shows what opens in its place.
 * A new value renders the component again, so give a value that keeps its identity until it changes.
 */
export function usePresence<T extends object | string>(open: boolean, value: T) {
  const ref = useRef<HTMLElement>(null);
  // Set while the element is in the page, and dropped after the exit, so a closed element holds no old value.
  const [kept, setKept] = useState(open ? value : undefined);

  if (open && kept !== value) {
    setKept(value);
  }

  const closing = !open && kept !== undefined;

  useIsomorphicLayoutEffect(() => {
    if (!closing) {
      return;
    }

    const element = ref.current;
    let cancelled = false;
    // React 18 and React 19 read the inert prop differently, so the hook sets the attribute.
    element?.setAttribute('inert', '');
    // getAnimations() updates the style first, so it gets the transitions that `closing` starts. jsdom has no getAnimations().
    const transitions = element?.getAnimations?.() ?? [];

    void Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
      if (!cancelled) {
        setKept(undefined);
      }
    });

    // When the element opens again during its exit, it stays, and its transition reverses from where it is.
    return () => {
      cancelled = true;
      element?.removeAttribute('inert');
    };
  }, [closing]);

  return { shown: open ? value : kept, closing, ref };
}
