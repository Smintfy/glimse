'use client';

import { cn } from 'cn';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { CloseIcon, GearIcon, SealIcon } from '@/app/redesign/_board/icons';
import { forced, noActions, previewCount, shownEntry, type CandidateProps, type Scene } from '@/app/redesign/_board/scene';
import s from './capsule.module.css';
import { CollapseIcon } from './icons';
import { MachineList, MachinePage, ReadoutView, Settings, type Shared } from './pages';
import { describe, namedEntry, pillReadout, trackLatest, type Latest } from './readout';
import { useTips, type ForcedTip } from './tips';

/** How long the page stays while the capsule gets small. It is the duration of that transition in the style sheet. */
const EXIT_MS = 180;

export function CapsuleOverlay({ scene, view, act, layout }: CandidateProps) {
  const dock = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const corner = layout === 'corner';
  // A transition needs a length at both ends, so the width of the closed pill is measured.
  const closed = useSize(measure, corner);

  // The page of a panel that closes stays as it was, also when the close changes the page.
  const [last, setLast] = useState(view);

  if (view.open && last !== view) setLast(view);
  const [mounted, setMounted] = useState(view.open);

  if (view.open && !mounted) setMounted(true);

  useEffect(() => {
    if (view.open || !mounted) return;
    const timer = setTimeout(() => setMounted(false), EXIT_MS);

    return () => clearTimeout(timer);
  }, [view.open, mounted]);

  const forcedTip: ForcedTip | undefined = view.copied
    ? { id: `copy:${view.copied.action}`, label: view.copied.ok ? 'Copied' : 'Copy failed' }
    : view.tooltip === undefined
      ? undefined
      : { id: view.tooltip };

  const tips = useTips({ frame: dock, forced: forcedTip, outside: !view.open, corner: view.corner });
  const focus = useFocusInside(dock);
  const latest = useLatestLeaves(scene);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.defaultPrevented) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      act.release();

      return;
    }

    const { target } = event;
    const page = event.currentTarget.querySelector<HTMLElement>('[data-view]');

    if (!(target instanceof HTMLElement) || !page?.contains(target) || event.altKey || event.ctrlKey) return;

    // A form control keeps its own keys.
    if (target.closest('select, input, textarea')) return;
    const move = moveOf(event);
    const row = target.closest<HTMLElement>('[data-nav]');

    if (move !== undefined && (row || target === page)) {
      const rows = [...page.querySelectorAll<HTMLElement>('[data-nav]')];
      const index = row ? rows.indexOf(row) : -1;
      const end = rows.length - 1;
      const next = move === 'first' ? 0 : move === 'last' ? end : index === -1 ? (move === 1 ? 0 : end) : Math.max(0, Math.min(end, index + move));

      event.preventDefault();
      rows.at(next)?.focus();

      return;
    }

    if (event.metaKey || view.page.kind !== 'machine') return;

    if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      act.cycleMachine(event.key === ']' ? 1 : -1);
    }
  }

  const top = view.corner.startsWith('top');
  const bar = <Bar scene={scene} view={view} act={act} latest={latest} tools={mounted} />;

  return (
    <div className={s.root} data-layout={layout} data-corner={view.corner}>
      <div
        ref={dock}
        className={s.dock}
        style={{ '--c-closed-w': closed && `${Math.ceil(closed.width)}px` }}
        data-open={view.open}
        data-previewing={previewCount(scene) > 0 || undefined}
        data-measured={closed !== undefined || undefined}
        onKeyDown={onKeyDown}
        onKeyDownCapture={() => {
          focus.expect('key');
          tips.hide();
        }}
        // Enter on a button sends a click with no pointer. Its detail is 0.
        onClickCapture={(event) => focus.expect(event.detail === 0 ? 'key' : 'pointer')}
        onChangeCapture={(event) => {
          if (event.target instanceof HTMLSelectElement) focus.expect('select');
        }}
        {...tips.handlers}
      >
        <section className={s.capsule} aria-label="Kotick">
          {top && bar}
          {mounted && <Page scene={scene} view={view.open ? view : last} act={act} latest={latest} open={view.open} />}
          {!top && bar}
        </section>
        {corner && (
          <div ref={measure} className={s.measure} aria-hidden="true" inert>
            <Bar scene={scene} view={{ ...view, open: false, force: undefined }} act={noActions} latest={latest} still />
          </div>
        )}
        {tips.element}
        <span className={s.visuallyHidden} role="status">
          {forcedTip?.label}
        </span>
      </div>
    </div>
  );
}

/** The pill and the copy that gives its width use one record, so that they name the same leaf. */
function useLatestLeaves(scene: Scene): Latest {
  const [seen, setSeen] = useState(() => trackLatest(scene, undefined));
  const next = trackLatest(scene, seen);

  if (next !== seen) setSeen(next);

  return next.latest;
}

type Move = 1 | -1 | 'first' | 'last';

function moveOf(event: KeyboardEvent): Move | undefined {
  switch (event.key) {
    case 'ArrowDown':
      return event.metaKey ? 'last' : 1;
    case 'ArrowUp':
      return event.metaKey ? 'first' : -1;
    case 'Home':
      return 'first';
    case 'End':
      return 'last';
    default:
      return undefined;
  }
}

interface Size {
  width: number;
  height: number;
}

/** The size of the element, or undefined before the first layout. */
function useSize(ref: RefObject<HTMLElement | null>, enabled: boolean): Size | undefined {
  const [size, setSize] = useState<Size>();

  useLayoutEffect(() => {
    const element = ref.current;

    if (!enabled || !element) return;

    const read = (): void => {
      const { width, height } = element.getBoundingClientRect();

      setSize((current) => (current?.width === width && current.height === height ? current : { width, height }));
    };

    const observer = new ResizeObserver(read);

    read();
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref, enabled]);

  return size;
}

type Arrival = 'pointer' | 'key' | 'select';

interface Departure {
  how: Arrival;
  /** The control that had the focus. */
  from: HTMLElement;
  /** The machine of the page that showed. */
  machineId: string | undefined;
}

/**
 * A click or a key can take away the control that has the focus: a row of the list goes when its machine opens.
 * Then the focus goes to the new page, or to the pill when the panel closes, so that the keys of the overlay still work.
 * The focus moves only when the page has dropped it. A focus that the user put in the app stays there.
 */
function useFocusInside(dock: RefObject<HTMLElement | null>) {
  const departure = useRef<Departure>(undefined);

  useLayoutEffect(() => {
    const left = departure.current;
    const root = dock.current;
    const active = document.activeElement;

    departure.current = undefined;

    if (!left || !root) return;
    const gone = !left.from.isConnected || left.from.closest('[inert]') !== null;

    if (!gone || (active !== null && active !== document.body && active !== left.from)) return;
    const page = root.querySelector<HTMLElement>('[data-view]:not([inert] *)');
    const rows = left.how === 'key' && page ? [...page.querySelectorAll<HTMLElement>('[data-nav]')] : [];

    const target =
      left.how === 'select'
        ? page?.querySelector<HTMLElement>('select')
        : (rows.find((row) => row.dataset.machine !== undefined && row.dataset.machine === left.machineId) ?? rows.at(0));

    (target ?? page ?? root.querySelector<HTMLElement>('[data-main]'))?.focus({ preventScroll: true });
  });

  return {
    expect(how: Arrival): void {
      const root = dock.current;
      const from = document.activeElement;

      departure.current =
        root && from instanceof HTMLElement && root.contains(from)
          ? { how, from, machineId: root.querySelector<HTMLElement>('[data-view]')?.dataset.machine }
          : undefined;
    },
  };
}

function Page({ scene, view, act, latest, open }: Shared & { open: boolean }) {
  const entry = shownEntry(scene, view);
  const kind = view.page.kind === 'settings' ? 'settings' : entry ? 'machine' : 'machines';
  const drawer = entry && (view.tab === 'context' || view.tab === 'events') ? view.tab : undefined;

  return (
    <div className={s.page} data-open={open} inert={!open}>
      <div
        key={entry ? entry.instance.key : kind}
        className={s.view}
        data-view
        data-kind={kind}
        data-machine={entry?.machine.id}
        data-drawer={drawer}
        tabIndex={-1}
      >
        {kind === 'settings' ? (
          <Settings scene={scene} view={view} act={act} />
        ) : entry ? (
          <MachinePage scene={scene} view={view} act={act} entry={entry} />
        ) : (
          <MachineList scene={scene} view={view} act={act} latest={latest} />
        )}
      </div>
    </div>
  );
}

interface BarProps extends Shared {
  /** The copy that gives the width of the closed pill. It has no animation and no tooltip. */
  still?: boolean;
  /** Settings and collapse show. They stay while the panel closes. */
  tools?: boolean;
}

/** The pill row. It is the whole launcher while the panel is closed, and the toolbar while it is open. */
export function Bar({ scene, view, act, latest, still = false, tools = view.open }: BarProps) {
  const entry = namedEntry(scene, view);
  const readout = entry && pillReadout(scene, entry, latest);
  const count = previewCount(scene);
  const onList = view.open && view.page.kind !== 'settings' && !shownEntry(scene, view);
  const summary = entry && readout ? `${entry.machine.id}, ${describe(readout)}` : 'no machines';

  return (
    <div className={s.bar} data-open={view.open} data-previewing={count > 0 || undefined}>
      <div className={s.identity}>
        <button
          type="button"
          className={s.main}
          aria-label={view.open ? `Machines. ${summary}` : `Kotick: ${summary}. Open the panel`}
          aria-expanded={view.open}
          data-main
          data-force={forced(view, 'launcher')}
          data-tip={still ? undefined : view.open ? 'Machines' : 'Kotick'}
          data-keys={view.open ? undefined : scene.shortcut}
          data-tip-id={still ? undefined : 'launcher'}
          onClick={() => (view.open ? act.back() : act.setOpen(true))}
        />
        <span className={s.seal} data-selected={onList || undefined}>
          <SealIcon />
        </span>
        {entry && readout ? (
          <>
            <span className={s.name}>{entry.machine.id}</span>
            <span className={s.chip} data-kind={readout.kind}>
              <ReadoutView readout={readout} ticking={!still} />
              {count > 0 && (
                <button
                  type="button"
                  className={s.release}
                  aria-label={count === 1 ? 'Release the preview' : `Release all ${count} previews`}
                  data-force={forced(view, 'release')}
                  data-tip={still ? undefined : count === 1 ? 'Release' : 'Release all'}
                  data-keys="Esc"
                  data-tip-id={still ? undefined : 'release'}
                  onClick={() => act.release()}
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </span>
          </>
        ) : (
          <span className={s.none}>No machines</span>
        )}
      </div>
      {tools && (
        <div className={s.tools} inert={!view.open}>
          <button
            type="button"
            className={s.iconButton}
            aria-label="Settings"
            aria-pressed={view.page.kind === 'settings'}
            data-selected={view.page.kind === 'settings' || undefined}
            data-force={forced(view, 'settings')}
            data-tip="Settings"
            data-tip-id="settings"
            onClick={act.openSettings}
          >
            <GearIcon />
          </button>
          <button
            type="button"
            className={cn(s.iconButton, s.collapse)}
            aria-label="Collapse"
            data-force={forced(view, 'close')}
            data-tip="Collapse"
            data-keys={scene.shortcut}
            data-tip-id="close"
            onClick={() => act.setOpen(false)}
          >
            <CollapseIcon />
          </button>
        </div>
      )}
    </div>
  );
}
