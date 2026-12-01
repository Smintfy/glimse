'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CloseIcon, GearIcon, SealIcon } from '@/app/redesign/_board/icons';
import {
  findEntry,
  forced,
  isUndeclared,
  previewCount,
  shortcutRows,
  shownEntry,
  shownLeavesOf,
  type CandidateProps,
  type Entry,
  type ForcedState,
  type Scene,
  type ShortcutRow,
  type Source,
  type View,
} from '@/app/redesign/_board/scene';
import s from './bench.module.css';
import { DetailColumn } from './detail';
import { TargetIcon } from './icons';
import { MachinesColumn } from './machines';
import { Scroller, type Shared } from './shared';
import { StatesColumn } from './states';
import { Tips, tip } from './tips';

/** The time of the exit animation of the panel. */
const EXIT_MS = 100;

/** Keeps the panel in the page while it animates out. */
function usePresence(open: boolean): 'open' | 'closing' | 'closed' {
  const [present, setPresent] = useState(open);

  if (open && !present) setPresent(true);

  useEffect(() => {
    if (open || !present) return;
    const timer = setTimeout(() => setPresent(false), EXIT_MS);

    return () => clearTimeout(timer);
  }, [open, present]);

  return open ? 'open' : present ? 'closing' : 'closed';
}

/** The key that moves the focus along the rows of a column, as a step or as an end. */
function moveOf(event: KeyboardEvent, apple: boolean): 1 | -1 | 'first' | 'last' | undefined {
  const toEnd = apple ? event.metaKey : false;

  if (event.altKey || event.ctrlKey || (event.metaKey && !toEnd)) return undefined;

  switch (event.key) {
    case 'ArrowUp':
      return toEnd ? 'first' : -1;
    case 'ArrowDown':
      return toEnd ? 'last' : 1;
    case 'Home':
      return 'first';
    case 'End':
      return 'last';
    default:
      return undefined;
  }
}

export function BenchOverlay({ scene, view, act, layout }: CandidateProps) {
  const root = useRef<HTMLDivElement>(null);
  const presence = usePresence(view.open);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const { target } = event;

    // A select keeps its own keys.
    if (event.defaultPrevented || !(target instanceof HTMLElement) || target.closest('select')) return;
    const move = moveOf(event, scene.apple);

    if (move !== undefined) {
      const rows = [...(target.closest('[data-column]')?.querySelectorAll<HTMLElement>('[data-row]') ?? [])];
      const index = rows.indexOf(target.closest<HTMLElement>('[data-row]') ?? target);
      const next = move === 'first' ? 0 : move === 'last' ? rows.length - 1 : Math.min(Math.max(index + move, 0), rows.length - 1);

      if (rows.length === 0) return;
      event.preventDefault();
      rows[next].focus();

      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      act.release();

      return;
    }

    if ((event.key === '[' || event.key === ']') && view.page.kind === 'machine') {
      event.preventDefault();
      // The states of the next machine replace the row that has the focus. The panel takes the focus, so the keys still work.
      event.currentTarget.querySelector<HTMLElement>('section')?.focus();
      act.cycleMachine(event.key === ']' ? 1 : -1);
    }
  }

  return (
    <div ref={root} className={s.root} data-layout={layout} data-corner={view.corner} onKeyDown={onKeyDown}>
      <div className={s.dock}>
        <Launcher
          count={previewCount(scene)}
          open={view.open}
          shortcut={scene.shortcut}
          side={view.corner.endsWith('left') ? 'right' : 'left'}
          force={forced(view, 'launcher')}
          onToggle={() => act.setOpen(!view.open)}
        />
      </div>
      {presence !== 'closed' && <Panel scene={scene} view={view} act={act} closing={presence === 'closing'} />}
      <Tips root={root} forced={view.tooltip} />
    </div>
  );
}

interface LauncherProps {
  /** The count of previews. */
  count: number;
  open?: boolean;
  shortcut?: string;
  /** The side of the launcher that has room for its tooltip. */
  side?: 'left' | 'right';
  force?: ForcedState;
  onToggle?(): void;
}

export function Launcher({ count, open = false, shortcut, side = 'left', force, onToggle }: LauncherProps) {
  return (
    <button
      type="button"
      className={s.launcher}
      aria-label={count === 0 ? 'Kotick' : `Kotick, ${count} preview${count === 1 ? '' : 's'} on`}
      aria-expanded={open}
      data-previewing={count > 0 || undefined}
      data-force={force}
      {...tip(open ? 'Close' : 'Kotick', { id: 'launcher', keys: shortcut, side })}
      onClick={onToggle}
    >
      <SealIcon size={16} />
      {count > 0 && (
        <span key={count} className={s.badge} aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}

/** What the body of the panel shows. */
type Body = { kind: 'empty' } | { kind: 'settings' } | { kind: 'idle' } | { kind: 'machine'; entry: Entry };

function bodyOf(scene: Scene, view: View): Body {
  if (view.page.kind === 'settings') return { kind: 'settings' };

  if (scene.machines.length === 0) return { kind: 'empty' };
  const entry = shownEntry(scene, view);

  return entry ? { kind: 'machine', entry } : { kind: 'idle' };
}

/** The columns that the narrow layout can show, one at a time. */
const SEGMENTS = [
  { segment: 'machines', label: 'Machines' },
  { segment: 'states', label: 'States' },
  { segment: 'context', label: 'Context' },
  { segment: 'events', label: 'Events' },
] as const;

type Segment = (typeof SEGMENTS)[number]['segment'];

function segmentOf(body: Body, view: View): Segment | 'settings' {
  if (body.kind === 'settings') return 'settings';

  if (body.kind !== 'machine') return 'machines';

  return view.tab === 'context' || view.tab === 'events' ? view.tab : 'states';
}

function Panel({ scene, view, act, closing }: Shared & { closing: boolean }) {
  const body = bodyOf(scene, view);
  const entry = body.kind === 'machine' ? body.entry : undefined;
  const segment = segmentOf(body, view);
  // The key of the instance that was open before the settings, so that a second press of the button goes back to it.
  const [returnTo, setReturnTo] = useState<string>();

  function toggleSettings(): void {
    if (body.kind !== 'settings') {
      setReturnTo(entry?.instance.key);
      act.openSettings();

      return;
    }

    const before = findEntry(scene, returnTo);

    if (before) act.pickInstance(before.instance.key);
    else act.back();
  }

  return (
    <section className={s.panel} aria-label="Kotick" tabIndex={-1} data-tip-bounds data-closing={closing || undefined}>
      <header className={s.topBar}>
        <span className={s.brand}>
          <SealIcon size={16} />
          <h2 className={s.wordmark}>kotick</h2>
        </span>
        <span className={s.divider} />
        <span className={s.path} {...tip(scene.pathname, { side: 'below', align: 'start', whenCut: true })}>
          <bdi>{scene.pathname}</bdi>
        </span>
        <span className={s.spacer} />
        <PreviewStatus count={previewCount(scene)} />
        <button
          type="button"
          className={s.iconButton}
          aria-label="Settings"
          aria-pressed={body.kind === 'settings'}
          data-force={forced(view, 'settings')}
          {...tip(body.kind === 'settings' ? 'Close the settings' : 'Settings', { id: 'settings', side: 'below', align: 'end' })}
          onClick={toggleSettings}
        >
          <GearIcon />
        </button>
        <button
          type="button"
          className={s.iconButton}
          aria-label="Close"
          data-force={forced(view, 'close')}
          {...tip('Close', { id: 'close', keys: scene.shortcut, side: 'below', align: 'end' })}
          onClick={() => act.setOpen(false)}
        >
          <CloseIcon />
        </button>
      </header>
      <Segments
        selected={segment === 'settings' ? undefined : segment}
        machine={entry !== undefined}
        events={scene.log.length}
        previewing={previewCount(scene) > 0}
        force={forced(view, 'back')}
        onPick={(next) => (next === 'machines' ? act.back() : act.setTab(next))}
      />
      <div className={s.body} data-show={segment}>
        {body.kind === 'empty' ? (
          <Empty />
        ) : (
          <>
            <MachinesColumn scene={scene} view={view} act={act} />
            {body.kind === 'settings' ? (
              <Settings scene={scene} />
            ) : (
              <>
                <StatesColumn scene={scene} view={view} act={act} entry={entry} />
                <DetailColumn scene={scene} view={view} act={act} entry={entry} />
              </>
            )}
          </>
        )}
      </div>
      <StatusBar scene={scene} entry={entry} force={forced(view, 'release-all')} onRelease={() => act.release()} />
    </section>
  );
}

/** The count of previews on the page. The status bar tells of the one instance that the panel shows. */
export function PreviewStatus({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <span className={s.previewStatus} {...tip(count === 1 ? 'A preview is on' : `${count} previews are on`, { side: 'below' })}>
      <TargetIcon />
      <span>
        <span key={count} className={s.tick}>
          {count}
        </span>
        <span className={s.previewWord}>{count === 1 ? ' preview' : ' previews'}</span>
      </span>
    </span>
  );
}

interface SegmentsProps {
  selected: Segment | undefined;
  /** A machine is open, so its three columns can show. */
  machine: boolean;
  /** The count of blocked events. */
  events: number;
  previewing: boolean;
  /** The forced look of the Machines segment, which goes back to the list. */
  force?: ForcedState;
  onPick?(segment: Segment): void;
}

/** The narrow layout shows one column at a time, and this row selects it. */
export function Segments({ selected, machine, events, previewing, force, onPick }: SegmentsProps) {
  return (
    <nav className={s.segments} aria-label="Columns">
      {SEGMENTS.map(({ segment, label }) => (
        <button
          key={segment}
          type="button"
          className={s.segment}
          aria-pressed={selected === segment}
          disabled={segment !== 'machines' && !machine}
          data-force={segment === 'machines' ? force : undefined}
          onClick={() => onPick?.(segment)}
        >
          <span>
            {label}
            {segment === 'events' && events > 0 && (
              <span key={events} className={s.tabCount} data-previewing={previewing || undefined}>
                {events}
              </span>
            )}
          </span>
        </button>
      ))}
    </nav>
  );
}

function Empty() {
  return (
    <div className={s.empty}>
      <span className={s.emptyMark}>
        <SealIcon size={20} />
      </span>
      <h3 className={s.emptyTitle}>No machines yet</h3>
      <p>
        Hooks from <code>kotick/xstate</code> and <code>kotick/reducer</code> register their machines as they mount. <code>connect()</code>{' '}
        registers XState actors created outside React.
      </p>
    </div>
  );
}

const FROM: Record<Source, string> = {
  recorded: 'from recording',
  fixture: 'from fixture',
  live: 'from live context',
};

interface StatusBarProps {
  scene: Scene;
  /** The instance that the panel shows. */
  entry: Entry | undefined;
  force?: ForcedState;
  onRelease?(): void;
}

export function StatusBar({ scene, entry, force, onRelease }: StatusBarProps) {
  const preview = entry && scene.previews[entry.instance.key];
  const machines = scene.machines.length;
  const previews = previewCount(scene);

  if (!entry) {
    return (
      <footer className={s.statusBar} data-mode="none">
        <span className={s.statusText}>
          <bdi>
            {machines === 0 ? 'no machines' : `${machines} machine${machines === 1 ? '' : 's'}`}
            {machines > 0 && <span className={s.statusDot}>·</span>}
            {machines > 0 && (
              <span className={previews > 0 ? s.amber : undefined}>
                {previews === 0 ? 'no previews' : `${previews} preview${previews === 1 ? '' : 's'}`}
              </span>
            )}
          </bdi>
        </span>
      </footer>
    );
  }

  if (!preview) {
    const leaves = shownLeavesOf(scene, entry.instance);

    return (
      <footer className={s.statusBar} data-mode="live">
        <span className={s.statusGlyph}>
          <span className={s.glyph} data-kind="live" />
        </span>
        <span className={s.statusWord}>live</span>
        <span className={s.statusText}>
          <bdi>
            {isUndeclared(entry) && 'in a state that is not declared'}
            {leaves.map((leaf, index) => (
              <span key={leaf}>
                {index > 0 && <span className={s.statusDot}>·</span>}
                {leaf}
              </span>
            ))}
          </bdi>
        </span>
      </footer>
    );
  }

  return (
    <footer className={s.statusBar} data-mode="preview">
      <span className={s.statusGlyph}>
        <TargetIcon />
      </span>
      <span className={s.statusWord}>preview</span>
      <span className={s.statusText}>
        <bdi>{preview.requested.join(', ')}</bdi>
      </span>
      <span className={s.statusFaint}>{FROM[preview.source]}</span>
      <button
        type="button"
        className={s.statusAction}
        data-force={force}
        {...tip('Release every preview', { align: 'end' })}
        onClick={onRelease}
      >
        <kbd>Esc</kbd>
        release
      </button>
    </footer>
  );
}

/** The names of the places of the shortcuts, in the words of this layout. */
const PLACES: Record<ShortcutRow['where'], string> = {
  Anywhere: 'Anywhere',
  'Machine list': 'Machines column',
  'Machine page': 'States column',
  Panel: 'Panel',
};

/** A place where shortcuts work, and its shortcuts. */
type Place = [ShortcutRow['where'], ShortcutRow[]];

function byPlace(rows: readonly ShortcutRow[]): Place[] {
  const places = new Map<ShortcutRow['where'], ShortcutRow[]>();

  for (const row of rows) {
    const place = places.get(row.where);

    if (place) place.push(row);
    else places.set(row.where, [row]);
  }

  return [...places];
}

/** The places in two columns of about the same height. A place is one line for its name and one line for each shortcut. */
function inColumns(places: readonly Place[]): Place[][] {
  const total = places.reduce((sum, [, rows]) => sum + rows.length + 1, 0);
  let before = 0;
  let split = 0;
  let least = Infinity;

  places.forEach(([, rows], index) => {
    const uneven = Math.abs(2 * before - total);

    if (uneven < least) {
      least = uneven;
      split = index;
    }

    before += rows.length + 1;
  });

  return [places.slice(0, split), places.slice(split)];
}

export function Keycap({ label }: { label: string }) {
  return <kbd className={s.keycap}>{label}</kbd>;
}

function Settings({ scene }: { scene: Scene }) {
  return (
    <div className={s.column} data-column="settings">
      <div className={s.colHead}>
        <div className={s.colTitle}>
          <h3 className={s.colName}>Keyboard shortcuts</h3>
        </div>
      </div>
      <Scroller>
        <div className={s.shortcuts}>
          {inColumns(byPlace(shortcutRows(scene))).map((places, column) => (
            <div key={column}>
              {places.map(([where, rows]) => (
                <section key={where} className={s.shortcutGroup}>
                  <h4 className={s.shortcutPlace}>{PLACES[where]}</h4>
                  <ul>
                    {rows.map(({ keys, action }) => (
                      <li key={action} className={s.shortcut}>
                        {action}
                        <span className={s.keys}>
                          {keys.map((key) => (
                            <Keycap key={key} label={key} />
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </div>
      </Scroller>
    </div>
  );
}
