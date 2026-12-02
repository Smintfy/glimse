import { useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';

/**
 * Keeps an element in the page for its exit transition. `closing` is true during that time, and the element is inert.
 * Give `ref` to the element. The element goes when its own transitions end, so the CSS sets the time of the exit.
 */
export function usePresence(open: boolean) {
  const ref = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);
  const closing = !open && mounted;

  useIsomorphicLayoutEffect(() => {
    if (!closing) return;
    const element = ref.current;
    let cancelled = false;
    // React 18 and React 19 read the inert prop differently, so the hook sets the attribute.
    element?.setAttribute('inert', '');
    // getAnimations() updates the style first, so it gets the transitions that `closing` starts. jsdom has no getAnimations().
    const transitions = element?.getAnimations?.() ?? [];

    void Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
      if (!cancelled) setMounted(false);
    });

    // When the element opens again during its exit, it stays, and its transition reverses from where it is.
    return () => {
      cancelled = true;
      element?.removeAttribute('inert');
    };
  }, [closing]);

  return { mounted, closing, ref };
}
