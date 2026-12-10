import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import type { Tab } from '../utils/model';
import { Count } from './kit';

const TABS: ReadonlyArray<{ tab: Tab; label: string }> = [
  { tab: 'states', label: 'States' },
  { tab: 'context', label: 'Context' },
  { tab: 'events', label: 'Events' },
];

interface TabsProps {
  tab: Tab;
  /** The prefix of the ids of the tabs and of their panels. */
  baseId: string;
  /** The number of blocked events. */
  events: number;
  onSelect: (tab: Tab) => void;
}

/**
 * The tabs are in the DOM twice. The copy on top has the look of a selected tab, and a clip path shows only the part
 * of it that is over the selected tab. When the selection changes, the clip slides, so the fill and the color of the
 * text change as one shape.
 */
export function Tabs({ tab, baseId, events, onSelect }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const onRef = useRef<HTMLDivElement>(null);
  // The tab that the fill is on. Undefined until the fill has its first place.
  const placed = useRef<Tab>(undefined);

  function place(slide: boolean): void {
    const list = listRef.current;
    const on = onRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');

    if (!list || !on || !selected) {
      return;
    }

    const right = list.clientWidth - selected.offsetLeft - selected.offsetWidth;
    const bottom = list.clientHeight - selected.offsetTop - selected.offsetHeight;
    // The fill slides only from one tab to the next. Its first place, and a new place for the same tab, have no transition.
    on.style.transition = slide ? '' : 'none';
    on.style.clipPath = `inset(${selected.offsetTop}px ${right}px ${bottom}px ${selected.offsetLeft}px round 6px)`;

    if (!slide) {
      // The browser takes the place before the transition comes back.
      // oxlint-disable-next-line typescript/no-meaningless-void-operator -- The read makes the browser lay out the fill, and void marks it as a statement.
      void on.offsetWidth;
      on.style.transition = '';
    }

    // Until this attribute is set, the selected tab draws its own fill. So the tabs are right before the script runs.
    list.dataset.ready = '';
  }

  useIsomorphicLayoutEffect(() => {
    place(placed.current !== undefined && placed.current !== tab);
    placed.current = tab;
  }, [tab, events]);

  // A tab can get a new width after it is placed. The observer is made once, so that it does not stop a slide.
  useEffect(() => {
    const list = listRef.current;
    const Observer = window.ResizeObserver;

    if (!list || !Observer) {
      return;
    }

    const widths = new Map<Element, number>();

    const observer = new Observer((entries) => {
      const changed = entries.some((entry) => widths.has(entry.target) && widths.get(entry.target) !== entry.contentRect.width);

      for (const entry of entries) {
        widths.set(entry.target, entry.contentRect.width);
      }

      if (changed) {
        place(false);
      }
    });

    for (const child of list.querySelectorAll('[role="tab"]')) {
      observer.observe(child);
    }

    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;

    if (step === 0 || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    event.preventDefault();
    const index = TABS.findIndex((other) => other.tab === tab);
    const next = TABS[(index + step + TABS.length) % TABS.length].tab;
    onSelect(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  }

  return (
    <div ref={listRef} className="tabs" role="tablist" aria-label="Parts of the machine" onKeyDown={onKeyDown}>
      {TABS.map(({ tab: other, label }) => (
        <button
          key={other}
          type="button"
          role="tab"
          id={`${baseId}-${other}-tab`}
          className="tab"
          aria-selected={other === tab}
          aria-controls={`${baseId}-${other}`}
          tabIndex={other === tab ? 0 : -1}
          data-tab={other}
          onClick={() => onSelect(other)}
        >
          {label}
          {other === 'events' && events > 0 && <Count value={events} label="blocked" />}
        </button>
      ))}
      <div ref={onRef} className="tabs-on" aria-hidden="true">
        {TABS.map(({ tab: other, label }) => (
          <span key={other} className="tab">
            {label}
            {/* The copy is only a look, so its count has no data-part of the real count. */}
            {other === 'events' && events > 0 && <Count value={events} label="blocked" part="count-copy" />}
          </span>
        ))}
      </div>
    </div>
  );
}
