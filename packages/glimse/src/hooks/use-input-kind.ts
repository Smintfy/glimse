import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Says on the root element if the last input was a key or the pointer.
 * A change that a key starts has no transition, because a shortcut that the user repeats must not wait for one.
 */
export function useInputKind(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const set = (kind: 'key' | 'pointer') => () => {
      if (rootRef.current) {
        rootRef.current.dataset.input = kind;
      }
    };

    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    window.addEventListener('keydown', set('key'), options);
    window.addEventListener('pointerdown', set('pointer'), options);

    return () => listeners.abort();
  }, [rootRef]);
}
