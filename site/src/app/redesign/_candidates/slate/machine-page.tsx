'use client';

import { cn } from 'cn';
import { useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { AlertIcon, LockIcon } from '@/app/redesign/_board/icons';
import {
  forced,
  isUndeclared,
  labelOf,
  previewCount,
  shownLeavesOf,
  type Entry,
  type ForcedState,
  type Scene,
  type Source,
  type Tab,
} from '@/app/redesign/_board/scene';
import { ContextTab } from './context-tab';
import { EventsTab } from './events-tab';
import { Glyph, prefersReducedMotion, Tip, type Shared } from './kit';
import s from './slate.module.css';
import { StatesTab } from './states-tab';

const TABS: readonly { tab: Tab; label: string }[] = [
  { tab: 'states', label: 'States' },
  { tab: 'context', label: 'Context' },
  { tab: 'events', label: 'Events' },
];

/** The line of the selected tab starts at the place of the line of the last tab, and slides to its own place. */
function useSlidingLine(tab: Tab) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const last = useRef<{ left: number; width: number } | undefined>(undefined);

  useLayoutEffect(() => {
    const line = lineRef.current;
    const list = line?.closest('[role="tablist"]');

    if (!line || !list) return;
    const box = line.getBoundingClientRect();
    const next = { left: box.left - list.getBoundingClientRect().left, width: box.width };
    const from = last.current;
    last.current = next;

    if (!from || next.width === 0 || (from.left === next.left && from.width === next.width) || prefersReducedMotion()) return;

    line.animate([{ transform: `translateX(${from.left - next.left}px) scaleX(${from.width / next.width})` }, { transform: 'none' }], {
      duration: 200,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    });
  }, [tab]);

  return lineRef;
}

interface TabBarProps {
  tab: Tab;
  /** The prefix of the ids of the tabs and of their panel. */
  baseId: string;
  /** The number of blocked events. */
  events: number;
  /** A preview is on, so the UI can send more events that the panel blocks. */
  blocking: boolean;
  force?: { tab: Tab; state: ForcedState };
  onSelect?(tab: Tab): void;
}

export function TabBar({ tab, baseId, events, blocking, force, onSelect }: TabBarProps) {
  const lineRef = useSlidingLine(tab);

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
    <div className={s.tabs} role="tablist" aria-label="Parts of the machine" onKeyDown={onKeyDown}>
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
            {label}
            {other === 'events' && events > 0 && (
              <span key={events} className={s.count} data-size="small" data-tone={blocking ? 'accent' : undefined} data-bump>
                {events}
                <span className={s.visuallyHidden}> blocked</span>
              </span>
            )}
            {selected && <span ref={lineRef} className={s.tabLine} />}
          </button>
        );
      })}
    </div>
  );
}

/** What the status line says about the instance. */
export type Status =
  | { mode: 'live'; leaves: readonly string[] }
  | { mode: 'preview'; leaves: readonly string[]; source: Source }
  | { mode: 'read-only'; parent: string }
  | { mode: 'undeclared' };

export function statusOf(scene: Scene, entry: Entry): Status {
  const { instance } = entry;
  const preview = scene.previews[instance.key];

  if (instance.parentKey !== undefined) return { mode: 'read-only', parent: labelOf(scene, instance.parentKey) };

  if (preview) return { mode: 'preview', leaves: preview.requested, source: preview.source };

  if (isUndeclared(entry)) return { mode: 'undeclared' };

  return { mode: 'live', leaves: shownLeavesOf(scene, instance) };
}

function Leaves({ leaves, strong = false }: { leaves: readonly string[]; strong?: boolean }) {
  return (
    <span className={s.statusShown} data-strong={strong || undefined}>
      <span className={s.statusLeaf}>
        <bdi>{leaves[0]}</bdi>
      </span>
      {leaves.length > 1 && <span className={s.statusMore}>+{leaves.length - 1}</span>}
    </span>
  );
}

function StatusText({ status }: { status: Status }) {
  switch (status.mode) {
    case 'live':
      return (
        <>
          <strong className={s.statusMode}>Live</strong>
          {status.leaves.length === 0 ? <span className={s.statusPlain}>No states</span> : <Leaves leaves={status.leaves} />}
        </>
      );
    case 'preview':
      return (
        <>
          <strong className={s.statusMode}>Preview</strong>
          <span className={s.statusFlow}>
            <Leaves leaves={status.leaves} strong />
            <span className={s.statusNote}>from {status.source}</span>
          </span>
        </>
      );
    case 'read-only':
      return (
        <span className={s.statusPlain}>
          Read-only, child of <code>{status.parent}</code>
        </span>
      );
    case 'undeclared':
      return (
        <>
          <strong className={s.statusMode}>Live</strong>
          <span className={s.statusPlain}>in an undeclared state</span>
        </>
      );
  }
}

interface StatusLineProps {
  status: Status;
  /** The Release button of a preview. */
  release?: { force?: ForcedState; tip?: boolean; onClick?(): void };
}

/** What the app shows for the instance, in words. It is at the bottom of each tab. */
export function StatusLine({ status, release }: StatusLineProps) {
  return (
    <footer className={cn(s.strip, s.status)} data-mode={status.mode}>
      <span className={s.slot}>
        {status.mode === 'read-only' ? (
          <LockIcon />
        ) : status.mode === 'undeclared' ? (
          <AlertIcon />
        ) : (
          <Glyph kind={status.mode === 'preview' ? 'requested' : 'live'} />
        )}
      </span>
      <div key={status.mode} className={s.statusText} role="status">
        <StatusText status={status} />
      </div>
      {status.mode === 'preview' && (
        <span className={s.tipHost}>
          <button type="button" className={s.textButton} data-tone="accent" data-force={release?.force} onClick={release?.onClick}>
            Release
          </button>
          <Tip label="Release this preview" keys="Esc" align="end" open={release?.tip} />
        </span>
      )}
    </footer>
  );
}

export function MachinePage(props: Shared & { entry: Entry }) {
  const { scene, view, act, entry } = props;
  const tab = view.tab ?? 'states';
  const baseId = useId();

  return (
    <>
      <TabBar tab={tab} baseId={baseId} events={scene.log.length} blocking={previewCount(scene) > 0} onSelect={act.setTab} />
      <div key={tab} className={s.tabBody} role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${tab}-tab`}>
        {tab === 'states' ? <StatesTab {...props} /> : tab === 'context' ? <ContextTab {...props} /> : <EventsTab {...props} />}
      </div>
      <StatusLine
        status={statusOf(scene, entry)}
        release={{ force: forced(view, 'release'), tip: view.tooltip === 'release', onClick: () => act.release(entry.instance.key) }}
      />
    </>
  );
}
