'use client';

import { cn } from 'cn';
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { BackIcon, BoltIcon, BracesIcon, ForwardIcon, KeyboardIcon, PickerIcon, ReleaseIcon, SealIcon } from '@/app/redesign/_board/icons';
import { forced, previewCount, shownEntry, type CandidateProps, type Entry, type View } from '@/app/redesign/_board/scene';
import { Face } from './face';
import { NOTHING_SHOWN, showingOf, shownPopover, stepsOf, type PopoverId, type Showing, type Steps } from './model';
import { Popover, type Shared } from './popovers';
import { Hinted, useTooltips } from './tip';
import s from './remote.module.css';

/** The time that a closed popover stays, so that it can fade out. */
const POPOVER_EXIT_MS = 100;

/** The time that a popover has its late entrance when the bar opens with it: the wait, and then the fade. */
const POPOVER_LATE_MS = 320;

/** The control of the bar that opens each popover, by the name of its tooltip. */
const ANCHORS: Record<PopoverId, string> = {
  machines: 'machine',
  states: 'state',
  context: 'tool:context',
  events: 'tool:events',
  settings: 'tool:settings',
};

export function RemoteOverlay({ scene, view, act, layout }: CandidateProps) {
  const tips = useTooltips();
  // A tooltip that a specimen forces wins over the pointer.
  const seen: View = view.tooltip !== undefined || tips.shown === undefined ? view : { ...view, tooltip: tips.shown };
  const entry = shownEntry(scene, view);
  const popover = shownPopover(view, entry);
  const kept = useKept(popover, POPOVER_EXIT_MS);
  const opening = useOpening(view.open, POPOVER_LATE_MS);
  const steps = stepsOf(scene, view, entry);
  const root = useRef<HTMLDivElement>(null);
  const focus = useFocusKept(root, popover === undefined ? 'state' : ANCHORS[popover]);

  function step(leaf: string | undefined): void {
    if (!entry || leaf === undefined) return;

    // The stepper holds one leaf at a time. Without the release, a leaf of a different region stays in the preview.
    if (scene.previews[entry.instance.key]) act.release(entry.instance.key);
    act.toggleLeaf(leaf);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const { key } = event;

    // The arrow keys of a select change its option.
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.target instanceof HTMLSelectElement) return;
    // With the Command key, the left arrow and the brackets go back and forward in the history of the browser.
    const plain = !event.metaKey;

    if (plain && key === 'Escape') {
      if (previewCount(scene) > 0) act.release();
      else if (popover !== undefined) act.setPopover('none');
      else return;
    } else if (plain && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      step(key === 'ArrowLeft' ? steps.previous : steps.next);
    } else if (plain && (key === '[' || key === ']')) {
      act.cycleMachine(key === '[' ? -1 : 1);
      // The store shows the states of the new machine. This call keeps the popover that was open, or none.
      act.setPopover(view.popover);
    } else if (!moveFocus(event.currentTarget, key, event.metaKey)) {
      return;
    }

    event.preventDefault();
  }

  return (
    <div
      ref={root}
      className={s.root}
      data-layout={layout}
      data-corner={view.corner}
      onKeyDown={onKeyDown}
      {...tips.handlers}
      onFocus={(event) => {
        focus.onFocus();
        tips.handlers.onFocus(event);
      }}
      onBlur={(event) => {
        focus.onBlur(event);
        tips.handlers.onBlur();
      }}
    >
      <Bar scene={scene} view={seen} act={act} entry={entry} popover={popover} steps={steps} step={step} />
      {kept.value !== undefined && (
        <Popover key={kept.value} id={kept.value} scene={scene} view={seen} act={act} entry={entry} leaving={kept.leaving} late={opening} />
      )}
    </div>
  );
}

/**
 * Keeps the keyboard focus in the overlay when the control that has it goes off the page.
 * A pick in the list of machines takes its row away, and Clear takes itself away.
 * Without this, the focus goes to the body, and the keys of the overlay stop.
 */
function useFocusKept(root: { current: HTMLElement | null }, anchor: string) {
  // The focus is in the overlay, or it was when its control went away.
  const within = useRef(false);

  useEffect(() => {
    function onPointerDown(event: Event): void {
      if (event.target instanceof Node && !root.current?.contains(event.target)) within.current = false;
    }

    document.addEventListener('pointerdown', onPointerDown, true);

    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [root]);

  useLayoutEffect(() => {
    if (!within.current || document.activeElement !== document.body) return;
    root.current?.querySelector<HTMLElement>(`[data-tip="${anchor}"] button`)?.focus();
  });

  return {
    onFocus(): void {
      within.current = true;
    },
    // The focus goes to an element of the page. A control that goes away gives no such element.
    onBlur(event: FocusEvent<HTMLElement>): void {
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) within.current = false;
    },
  };
}

/** Keeps the last value for a time after the value goes, so that its element can fade out. */
function useKept<Value>(value: Value | undefined, ms: number): { value: Value | undefined; leaving: boolean } {
  const [last, setLast] = useState(value);

  if (value !== undefined && value !== last) setLast(value);

  useEffect(() => {
    if (value !== undefined) return;
    const timer = setTimeout(() => setLast(undefined), ms);

    return () => clearTimeout(timer);
  }, [value, ms]);

  return value === undefined ? { value: last, leaving: last !== undefined } : { value, leaving: false };
}

/** True for a time after the bar opens. */
function useOpening(open: boolean, ms: number): boolean {
  const [state, setState] = useState({ open, opening: false });

  if (state.open !== open) setState({ open, opening: open });

  useEffect(() => {
    if (!state.opening) return;
    const timer = setTimeout(() => setState((current) => ({ ...current, opening: false })), ms);

    return () => clearTimeout(timer);
  }, [state.opening, ms]);

  return state.opening;
}

/** Moves the keyboard focus to a different row of the open popover. Returns false when the key is not for the rows. */
function moveFocus(root: HTMLElement, key: string, toEnd: boolean): boolean {
  const up = key === 'ArrowUp';

  if (!up && key !== 'ArrowDown' && key !== 'Home' && key !== 'End') return false;
  const rows = [...root.querySelectorAll<HTMLElement>('[data-row]:not([aria-disabled="true"])')];
  const last = rows.length - 1;

  if (last < 0) return false;
  const at = rows.findIndex((row) => row === document.activeElement);
  const first = key === 'Home' || (up && toEnd);
  const end = key === 'End' || (!up && toEnd);
  const to = first ? 0 : end ? last : up ? (at <= 0 ? last : at - 1) : at === last ? 0 : at + 1;

  rows[to].focus();

  return true;
}

const TOOLS = [
  { id: 'settings', name: 'Shortcuts', Icon: KeyboardIcon },
  { id: 'events', name: 'Blocked events', Icon: BoltIcon },
  { id: 'context', name: 'Context', Icon: BracesIcon },
] as const satisfies readonly { id: PopoverId; name: string; Icon: typeof KeyboardIcon }[];

interface BarProps extends Shared {
  entry: Entry | undefined;
  popover: PopoverId | undefined;
  steps: Steps;
  step(leaf: string | undefined): void;
}

function Bar({ scene, view, act, entry, popover, steps, step }: BarProps) {
  const right = view.corner.endsWith('right');
  const count = previewCount(scene);
  const blocked = scene.log.length;
  const showing = entry ? showingOf(scene, entry) : NOTHING_SHOWN;
  // No tooltip of the bar shows while a popover is open, because the tooltip opens on the same side.
  const quiet = popover !== undefined;
  const toggle = (id: PopoverId) => () => act.setPopover(popover === id ? 'none' : id);
  // Each list below starts at the corner. The DOM has the order of the screen, so that Tab goes from left to right.
  const fromCorner = (items: ReactNode[]) => (right ? [...items].reverse() : items);

  const seal = (
    <Hinted
      key="seal"
      view={view}
      target="launcher"
      label={view.open ? 'Close' : 'Kotick'}
      keys={scene.shortcut}
      side={view.open ? 'bar' : right ? 'left' : 'right'}
      align={!view.open ? 'center' : right ? 'end' : 'start'}
      quiet={quiet}
      className={s.sealHost}
    >
      <button
        type="button"
        className={s.seal}
        aria-label={view.open ? 'Close Kotick' : count === 0 ? 'Kotick' : `Kotick, ${count} preview${count === 1 ? '' : 's'} active`}
        aria-expanded={view.open}
        data-force={forced(view, 'launcher')}
        onClick={() => act.setOpen(!view.open)}
      >
        <SealIcon size={18} />
        {count > 0 && (
          <span key={count} className={s.count} aria-hidden="true">
            {count}
          </span>
        )}
      </button>
    </Hinted>
  );

  const tools = TOOLS.map(({ id, name, Icon }, index) => {
    // The context belongs to an instance.
    const off = id === 'context' && !entry;

    return (
      <Hinted key={id} view={view} target={`tool:${id}`} label={off ? 'Select a machine first' : name} side="bar" quiet={quiet}>
        <button
          type="button"
          className={cn(s.tool, s.part)}
          style={{ '--i': index }}
          aria-label={id === 'events' && blocked > 0 ? `${name}, ${blocked}` : name}
          aria-expanded={popover === id}
          aria-disabled={off || undefined}
          data-force={forced(view, `tool:${id}`)}
          onClick={off ? undefined : toggle(id)}
        >
          <Icon />
          {id === 'events' && blocked > 0 && (
            <span key={blocked} className={s.badge} aria-hidden="true">
              {blocked > 99 ? '99+' : blocked}
            </span>
          )}
        </button>
      </Hinted>
    );
  });

  const arrow = (direction: 'previous' | 'next') => {
    const leaf = steps[direction];
    const before = direction === 'previous';

    return (
      <Hinted view={view} target={direction} label={before ? 'Previous state' : 'Next state'} keys={before ? '←' : '→'} side="bar" quiet={quiet}>
        <button
          type="button"
          className={cn(s.tool, s.part)}
          // The arrows keep their places in each corner, so the one that is nearer to the corner comes in first.
          style={{ '--i': before === right ? 5 : 3 }}
          aria-label={before ? 'Previous state' : 'Next state'}
          aria-disabled={leaf === undefined || undefined}
          data-force={forced(view, direction)}
          onClick={() => step(leaf)}
        >
          {before ? <BackIcon /> : <ForwardIcon />}
        </button>
      </Hinted>
    );
  };

  const stepper = (
    <div key="stepper" className={s.stepper}>
      {arrow('previous')}
      <Hinted view={view} target="state" label="States" side="bar" quiet={quiet} className={s.stateHost}>
        <button
          type="button"
          className={cn(s.stateButton, s.part)}
          style={{ '--i': 4 }}
          data-mode={showing.mode}
          aria-label={`States. ${describe(showing)}`}
          aria-expanded={popover === 'states'}
          aria-disabled={!entry || undefined}
          data-force={forced(view, 'state')}
          onClick={entry ? toggle('states') : undefined}
        >
          <StateLabel showing={showing} />
        </button>
      </Hinted>
      {arrow('next')}
    </div>
  );

  const far = (
    <div key="far" className={s.far}>
      {fromCorner([
        <Hinted key="machine" view={view} target="machine" label="Machines" side="bar" quiet={quiet} className={s.machineHost}>
          <button
            type="button"
            className={cn(s.machine, s.part)}
            style={{ '--i': 6 }}
            aria-label={entry ? `Machines. ${entry.machine.id}` : 'Machines'}
            aria-expanded={popover === 'machines'}
            data-force={forced(view, 'machine')}
            onClick={toggle('machines')}
          >
            <span className={s.machineName} data-plain={!entry || undefined}>
              {entry ? entry.machine.id : scene.machines.length === 0 ? 'No machines' : 'Select a machine'}
            </span>
            <PickerIcon />
          </button>
        </Hinted>,
        <div key="release" className={s.releaseSlot} data-on={count > 0 || undefined} inert={count === 0}>
          <div className={s.part} style={{ '--i': 7 }}>
            <Hinted
              view={view}
              target="release-bar"
              label={count > 1 ? 'Release all previews' : 'Release the preview'}
              keys="Esc"
              side="bar"
              align={right ? 'start' : 'end'}
              quiet={quiet}
            >
              <button type="button" className={s.release} aria-label="Release" data-force={forced(view, 'release-bar')} onClick={() => act.release()}>
                <ReleaseIcon />
                <span className={s.releaseText}>Release</span>
                {count > 1 && <span className={s.pill}>{count}</span>}
              </button>
            </Hinted>
          </div>
        </div>,
      ])}
    </div>
  );

  const parts = (
    <div key="parts" className={s.parts} inert={!view.open}>
      {fromCorner([
        <div key="tools" className={s.tools}>
          {fromCorner([
            <span key="near" className={cn(s.divider, s.part)} style={{ '--i': 0 }} />,
            ...tools,
            <span key="far" className={cn(s.divider, s.part)} style={{ '--i': 3 }} />,
          ])}
        </div>,
        stepper,
        far,
      ])}
    </div>
  );

  return (
    <div className={s.dock} data-open={view.open || undefined}>
      <span className={s.surface} data-previewing={count > 0 || undefined} />
      {fromCorner([seal, parts])}
    </div>
  );
}

function describe(showing: Showing): string {
  if (showing.leaf === undefined) return showing.text;

  return showing.mode === 'preview' ? `Preview of ${showing.leaf}` : `Live in ${showing.leaf}`;
}

interface Turn {
  id: string;
  /** The label that goes out, until its animation ends. */
  before: Showing | undefined;
  now: Showing;
  count: number;
}

/** The label of the state button. When the leaf changes, the old label goes up and the new one comes from below. */
function StateLabel({ showing }: { showing: Showing }) {
  const id = `${showing.mode} ${showing.leaf ?? showing.text}`;
  const [turn, setTurn] = useState<Turn>({ id, before: undefined, now: showing, count: 0 });

  if (turn.id !== id) setTurn({ id, before: turn.now, now: showing, count: turn.count + 1 });

  return (
    <span className={s.ticker}>
      {turn.before && (
        <span
          key={`out ${turn.count}`}
          className={s.tick}
          data-move="out"
          aria-hidden="true"
          onAnimationEnd={() => setTurn((current) => ({ ...current, before: undefined }))}
        >
          <Face showing={turn.before} />
        </span>
      )}
      <span key={`in ${turn.count}`} className={s.tick} data-move={turn.count > 0 ? 'in' : undefined}>
        <Face showing={showing} />
      </span>
    </span>
  );
}
