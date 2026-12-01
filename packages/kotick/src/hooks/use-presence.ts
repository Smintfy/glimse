import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../utils/motion';

/** The time of the exit transition of the panel. */
const EXIT_MS = 120;

/** Keeps an element in the page for its exit transition. `closing` is true during that time. */
export function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);
  // Reduced motion has no exit, so the element goes at once.
  const closing = !open && mounted && !prefersReducedMotion();

  useEffect(() => {
    if (open || !mounted) return;

    if (!closing) {
      setMounted(false);

      return;
    }

    const timer = setTimeout(() => setMounted(false), EXIT_MS);

    return () => clearTimeout(timer);
  }, [open, mounted, closing]);

  return { mounted: open || closing, closing };
}
