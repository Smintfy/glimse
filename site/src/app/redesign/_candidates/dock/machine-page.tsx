'use client';

import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { Entry, ForcedState, Tab } from '@/app/redesign/_board/scene';
import { ContextTab } from './context-tab';
import { EventsTab } from './events-tab';
import { Count, type Shared } from './kit';
import { StatesTab } from './states-tab';
import s from './dock.module.css';

const TABS: readonly { tab: Tab; label: string }[] = [
  { tab: 'states', label: 'States' },
  { tab: 'context', label: 'Context' },
  { tab: 'events', label: 'Events' },
];

function TabLabel({ tab, label, events }: { tab: Tab; label: string; events: number }) {
  return (
    <>
      {label}
      {tab === 'events' && events > 0 && <Count value={events} label="blocked" />}
    </>
  );
}

interface TabsProps {
  tab: Tab;
  /** The prefix of the ids of the tabs and of their panel. */
  baseId: string;
  /** The number of blocked events. */
  events: number;
  force?: { tab: Tab; state: ForcedState };
  onSelect?(tab: Tab): void;
}

/**
 * The tabs are in the DOM twice. The copy on top has the look of a selected tab, and a clip path shows only the part
 * of it that is over the selected tab. When the selection changes, the clip slides, so the fill and the color of the
 * text change as one shape.
 */
export function Tabs({ tab, baseId, events, force, onSelect }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const onRef = useRef<HTMLDivElement>(null);
  // The tab that the fill is on. Undefined until the fill has its first place.
  const placed = useRef<Tab>(undefined);

  function place(slide: boolean): void {
    const list = listRef.current;
    const on = onRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');

    if (!list || !on || !selected) return;
    const right = list.clientWidth - selected.offsetLeft - selected.offsetWidth;
    const bottom = list.clientHeight - selected.offsetTop - selected.offsetHeight;
    // The fill slides only from one tab to the next. Its first place, and a new place for the same tab, have no transition.
    on.style.transition = slide ? '' : 'none';
    on.style.clipPath = `inset(${selected.offsetTop}px ${right}px ${bottom}px ${selected.offsetLeft}px round 6px)`;

    if (!slide) {
      // The browser takes the place before the transition comes back.
      void on.offsetWidth;
      on.style.transition = '';
    }

    // Until this attribute is set, the selected tab draws its own fill. So the page is right before the script runs.
    list.dataset.ready = '';
  }

  useLayoutEffect(() => {
    place(placed.current !== undefined && placed.current !== tab);
    placed.current = tab;
  }, [tab, events]);

  // A tab can get a new width after it is placed. The observer is made once, so that it does not stop a slide.
  useEffect(() => {
    const list = listRef.current;

    if (!list) return;
    const widths = new Map<Element, number>();

    const observer = new ResizeObserver((entries) => {
      const changed = entries.some((entry) => widths.has(entry.target) && widths.get(entry.target) !== entry.contentRect.width);

      for (const entry of entries) widths.set(entry.target, entry.contentRect.width);

      if (changed) place(false);
    });

    for (const child of list.querySelectorAll('[role="tab"]')) observer.observe(child);

    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;

    if (step === 0) return;
    event.preventDefault();
    const index = TABS.findIndex((other) => other.tab === tab);
    const next = TABS[(index + step + TABS.length) % TABS.length].tab;
    onSelect?.(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  }

  return (
    <div ref={listRef} className={s.tabs} role="tablist" aria-label="Parts of the machine" onKeyDown={onKeyDown}>
      {TABS.map(({ tab: other, label }) => {
        const selected = other === tab;

        return (
          <button
            key={other}
            type="button"
            role="tab"
            id={`${baseId}-${other}-tab`}
            className={s.tab}
            aria-selected={selected}
            aria-controls={selected ? `${baseId}-panel` : undefined}
            tabIndex={selected ? 0 : -1}
            data-tab={other}
            data-force={force?.tab === other ? force.state : undefined}
            onClick={() => onSelect?.(other)}
          >
            <TabLabel tab={other} label={label} events={events} />
          </button>
        );
      })}
      <div ref={onRef} className={s.tabsOn} aria-hidden="true">
        {TABS.map(({ tab: other, label }) => (
          <span key={other} className={s.tab}>
            <TabLabel tab={other} label={label} events={events} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function MachinePage(props: Shared & { entry: Entry }) {
  const { scene, view, act } = props;
  const tab = view.tab ?? 'states';
  const baseId = useId();

  return (
    <>
      <Tabs tab={tab} baseId={baseId} events={scene.log.length} onSelect={act.setTab} />
      <div key={tab} className={s.tabBody} role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${tab}-tab`} data-tab={tab}>
        {tab === 'states' ? <StatesTab {...props} /> : tab === 'context' ? <ContextTab {...props} /> : <EventsTab {...props} />}
      </div>
    </>
  );
}
