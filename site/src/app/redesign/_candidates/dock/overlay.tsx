'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { findEntry, previewCount, type CandidateProps } from '@/app/redesign/_board/scene';
import { Bar } from './bar';
import { useCornerDrag } from './drag';
import { prefersReducedMotion } from './kit';
import { modeOf } from './model';
import { Panel } from './panel';
import { useTooltips } from './tip';
import s from './dock.module.css';

/** The time of the exit transition of the panel. */
const EXIT_MS = 120;

/** Keeps the panel in the page for its exit transition. */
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

/**
 * Says on the root element if the last input was a key or the pointer.
 * A change that a key starts has no transition, because a shortcut that the user repeats must not wait for one.
 */
function useInputKind(rootRef: { current: HTMLElement | null }): void {
  useEffect(() => {
    const set = (kind: string) => () => {
      if (rootRef.current) rootRef.current.dataset.input = kind;
    };

    const onKey = set('key');
    const onPointer = set('pointer');
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);

    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [rootRef]);
}

interface Hit {
  machineId: string;
  box: { left: number; top: number; width: number; height: number };
}

interface PickLayerProps {
  onPick(machineId: string): void;
  onCancel(): void;
}

/**
 * Covers the page while the Pick tool is on. It frames the part of the app that a machine drives, and a click opens that machine.
 * The mock app names its machine in a `data-kotick-machine` attribute. The real overlay has no such link yet.
 */
function PickLayer({ onPick, onCancel }: PickLayerProps) {
  const [hit, setHit] = useState<Hit>();

  function find(event: PointerEvent<HTMLDivElement> | MouseEvent<HTMLDivElement>): Hit | undefined {
    const layer = event.currentTarget;
    const frame = layer.getBoundingClientRect();

    for (const element of document.elementsFromPoint(event.clientX, event.clientY)) {
      const owner = layer.parentElement?.contains(element) ? null : element.closest<HTMLElement>('[data-kotick-machine]');
      const machineId = owner?.dataset.kotickMachine;

      if (!owner || machineId === undefined) continue;
      const box = owner.getBoundingClientRect();

      return { machineId, box: { left: box.left - frame.left, top: box.top - frame.top, width: box.width, height: box.height } };
    }

    return undefined;
  }

  return (
    <div
      className={s.pickLayer}
      onPointerMove={(event) => setHit(find(event))}
      onPointerLeave={() => setHit(undefined)}
      // A tap has no move before it, so the click finds its own target.
      onClick={(event) => {
        const found = find(event);

        if (found) onPick(found.machineId);
        else onCancel();
      }}
    >
      {hit && (
        <span className={s.pickFrame} style={hit.box}>
          <span className={s.pickName}>{hit.machineId}</span>
        </span>
      )}
    </div>
  );
}

export function DockOverlay({ scene, view, act, layout }: CandidateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tips = useTooltips();
  // A tooltip that a specimen forces wins over the pointer.
  const seen = view.tooltip !== undefined || tips.shown === undefined ? view : { ...view, tooltip: tips.shown };
  const mode = modeOf(view);
  const drag = useCornerDrag({ rootRef, corner: view.corner, enabled: layout === 'corner', onMove: act.setCorner });
  // The panel goes away while the bar moves, and comes back from the new corner.
  const { mounted, closing } = usePresence(mode === 'panel' && !drag.moving, layout === 'corner');
  // The store goes from the settings to the list when the overlay closes. The panel keeps its page while it fades out.
  const [page, setPage] = useState(view.page);
  useInputKind(rootRef);

  if (mode === 'panel' && page !== view.page) setPage(view.page);
  // The machine page that the user was on. The Settings tool comes back to it. Back to the list forgets it.
  const [lastMachine, setLastMachine] = useState<string>();
  const machineNow = view.page.kind === 'machine' ? view.page.instanceKey : view.page.kind === 'machines' && view.open ? undefined : lastMachine;

  if (machineNow !== lastMachine) setLastMachine(machineNow);
  const resume = lastMachine !== undefined && findEntry(scene, lastMachine) ? lastMachine : undefined;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.defaultPrevented || event.key !== 'Escape' || event.target instanceof HTMLSelectElement) return;

    if (mode === 'pick') act.setPopover('none');
    else if (previewCount(scene) > 0) act.release();
    else return;

    event.preventDefault();
  }

  return (
    <div
      ref={rootRef}
      className={s.root}
      data-layout={layout}
      data-corner={view.corner}
      data-tips={tips.instant ? 'instant' : undefined}
      onKeyDown={onKeyDown}
      {...tips.handlers}
    >
      {mode === 'pick' && layout === 'corner' && (
        <PickLayer
          onPick={(machineId) => {
            act.openMachine(machineId);
            act.setTab('states');
          }}
          onCancel={() => act.setPopover('none')}
        />
      )}
      <div className={s.stack}>
        <Bar scene={scene} view={seen} act={act} mode={mode} resume={resume} dragging={drag.dragging} handlers={drag.handlers} />
        {mounted && <Panel scene={scene} view={mode === 'panel' ? seen : { ...seen, page }} act={act} closing={closing} />}
      </div>
    </div>
  );
}
