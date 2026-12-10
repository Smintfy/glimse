import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent } from 'react';
import { hasKeyboardFocus } from '../utils/focus';
import { useLatest } from './use-latest';
import { isElement } from '../utils/shortcut';

/** The time that the pointer rests on a control before its tooltip shows. */
const REST_MS = 400;

/** After a tooltip hides, the next one shows at once for this time, so a pass over the toolbar reads fast. */
const WARM_MS = 400;

function targetOf(node: EventTarget | null): string | undefined {
  return isElement(node) ? node.closest<HTMLElement>('[data-tip]')?.dataset.tip : undefined;
}

/**
 * Shows the tooltip of the control under the pointer, or of the control that has keyboard focus.
 * The first tooltip waits and fades in. The next ones show at once, with no fade.
 * Put the handlers on an element that holds every element with a `data-tip` attribute.
 */
export function useTooltips() {
  const [state, setState] = useState<{ shown: string | undefined; instant: boolean }>({ shown: undefined, instant: false });
  // The handlers read these between renders.
  const visible = useRef<string>(undefined);
  const hovered = useRef<string>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const warmUntil = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const hide = useLatest(() => show(undefined, true));
  // Esc closes a tooltip that shows, and the overlay gets no Esc for it, which would release the previews.
  // The overlay mounts before the pick layer, so this runs before the Esc of a pick too.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented || visible.current === undefined) {
        return;
      }

      event.preventDefault();
      hide.current();
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [hide]);

  function show(target: string | undefined, instant: boolean): void {
    clearTimeout(timer.current);

    if (target === undefined && visible.current !== undefined) {
      warmUntil.current = performance.now() + WARM_MS;
    }

    if (target === visible.current) {
      return;
    }

    visible.current = target;
    setState({ shown: target, instant });
  }

  const handlers = {
    onPointerOver(event: PointerEvent<HTMLElement>): void {
      const target = targetOf(event.target);

      if (target === hovered.current || event.pointerType === 'touch') {
        return;
      }

      hovered.current = target;
      clearTimeout(timer.current);
      const warm = visible.current !== undefined || performance.now() < warmUntil.current;

      if (target === undefined || warm) {
        show(target, warm);
      } else {
        timer.current = setTimeout(() => show(target, false), REST_MS);
      }
    },
    onPointerLeave(): void {
      hovered.current = undefined;
      show(undefined, false);
    },
    // A press is the answer to the tooltip. The tooltip goes, and the next one waits again.
    onPointerDown(): void {
      show(undefined, true);
      warmUntil.current = 0;
    },
    onFocus(event: FocusEvent<HTMLElement>): void {
      if (hasKeyboardFocus(event.target)) {
        show(targetOf(event.target), true);
      }
    },
    onBlur(): void {
      show(undefined, true);
    },
  };

  return { ...state, handlers };
}
