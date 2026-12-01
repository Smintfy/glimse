'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { shownEntry, type CandidateProps } from '@/app/redesign/_board/scene';
import { Header, type PageKind } from './header';
import { prefersReducedMotion, type Shared } from './kit';
import { Launcher } from './launcher';
import { MachineList } from './machine-list';
import { MachinePage } from './machine-page';
import { SettingsPage } from './settings-page';
import s from './slate.module.css';

/** The time of the exit animation of the panel. */
const EXIT_MS = 120;

/** Keeps the panel in the page for its exit animation. */
function usePresence(open: boolean, animated: boolean) {
  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open || !mounted) return;
    const timer = setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : EXIT_MS);

    return () => clearTimeout(timer);
  }, [open, mounted]);

  if (!animated) return { mounted: open, closing: false };

  return { mounted: open || mounted, closing: !open && mounted };
}

export function SlateOverlay({ scene, view, act, layout }: CandidateProps) {
  const { mounted, closing } = usePresence(view.open, layout === 'corner');
  // The store goes from the settings to the list when the panel closes. The panel keeps its page while it fades out.
  const [page, setPage] = useState(view.page);

  if (view.open && page !== view.page) setPage(view.page);

  return (
    <div className={s.root} data-layout={layout} data-corner={view.corner}>
      <Launcher scene={scene} view={view} act={act} />
      {mounted && <Panel scene={scene} view={view.open ? view : { ...view, page }} act={act} closing={closing} />}
    </div>
  );
}

function Panel(props: Shared & { closing: boolean }) {
  const { scene, view, act, closing } = props;
  const entry = shownEntry(scene, view);
  const page: PageKind = view.page.kind === 'settings' ? 'settings' : entry ? 'machine' : 'machines';
  const pageKey = entry ? entry.instance.key : page;
  const panelRef = useRef<HTMLElement>(null);
  const focusInside = useRef(false);

  // A new page removes the row that had the focus. The panel takes the focus, so that its keys still work.
  useEffect(() => {
    if (focusInside.current && document.activeElement === document.body) panelRef.current?.focus({ preventScroll: true });
  }, [pageKey]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.defaultPrevented || event.target instanceof HTMLSelectElement) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      act.release();

      return;
    }

    if (page !== 'machine' || event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      act.cycleMachine(event.key === ']' ? 1 : -1);
    }
  }

  return (
    <section
      ref={panelRef}
      className={s.panel}
      aria-label="Kotick"
      tabIndex={-1}
      data-page={page}
      data-closing={closing || undefined}
      onKeyDown={onKeyDown}
      onFocus={() => {
        focusInside.current = true;
      }}
      onBlur={(event) => {
        focusInside.current = event.currentTarget.contains(event.relatedTarget);
      }}
    >
      <Header {...props} entry={entry} page={page} />
      <div key={pageKey} className={s.page} data-page={page}>
        {page === 'settings' ? <SettingsPage scene={scene} /> : entry ? <MachinePage {...props} entry={entry} /> : <MachineList {...props} />}
      </div>
    </section>
  );
}
