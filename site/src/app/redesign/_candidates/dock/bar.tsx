'use client';

import { cn } from 'cn';
import type { ComponentType, HTMLAttributes, ReactNode } from 'react';
import { SealIcon } from '@/app/redesign/_board/icons';
import { forced, previewCount, type ForcedState } from '@/app/redesign/_board/scene';
import { CloseIcon, CursorIcon, GearIcon, GlobeIcon, SwitchIcon } from './icons';
import type { Shared } from './kit';
import { DOCS_URL, toolCenter, type Mode, type ToolId } from './model';
import { Tip } from './tip';
import s from './dock.module.css';

interface ToolProps {
  id: Exclude<ToolId, 'corner'>;
  name: string;
  Icon: ComponentType;
  /** The tool is in use. `accent` is a mode of the pointer, and it is blue. */
  on?: boolean;
  accent?: boolean;
  /** A preview is on, and the panel that shows it is closed. */
  dot?: boolean;
  /** A link to a page. It opens in a new tab. */
  href?: string;
  force?: ForcedState;
  onClick?(): void;
}

export function Tool({ id, name, Icon, on = false, accent = false, dot = false, href, force, onClick }: ToolProps) {
  const content = (
    <>
      <Icon />
      {dot && <span className={s.toolDot} />}
    </>
  );

  if (href !== undefined) {
    return (
      <a className={s.tool} href={href} target="_blank" rel="noreferrer" aria-label={name} data-tip={`tool:${id}`} data-force={force} draggable={false}>
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={s.tool}
      aria-label={name}
      aria-pressed={on}
      data-accent={accent || undefined}
      data-tip={`tool:${id}`}
      data-force={force}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

interface CornerButtonProps {
  open: boolean;
  /** The number of previews. The tile has a dot while a preview is on, and its name says the number. */
  count: number;
  force?: ForcedState;
  onClick?(): void;
}

/** The control at the corner end of the bar: the mark of kotick on the tile, and Close on the open bar. One click place opens and closes. */
export function CornerButton({ open, count, force, onClick }: CornerButtonProps) {
  const name = open ? 'Close Kotick' : count === 0 ? 'Kotick' : `Kotick, ${count} preview${count === 1 ? '' : 's'} active`;

  return (
    <button type="button" className={cn(s.tool, s.corner)} aria-label={name} aria-expanded={open} data-tip="tool:corner" data-force={force} onClick={onClick}>
      <span className={s.swap} data-on={!open || undefined}>
        <SealIcon size={18} />
      </span>
      <span className={s.swap} data-on={open || undefined}>
        <CloseIcon />
      </span>
      {count > 0 && !open && <span className={s.toolDot} />}
    </button>
  );
}

interface BarProps extends Shared {
  mode: Mode;
  /** The key of the instance whose page the panel shows again when the settings close. */
  resume?: string;
  dragging?: boolean;
  /** The pointer handlers of the drag to a corner. */
  handlers?: HTMLAttributes<HTMLDivElement>;
}

export function Bar({ scene, view, act, mode, resume, dragging = false, handlers }: BarProps) {
  const right = view.corner.endsWith('right');
  const open = mode !== 'closed';
  const count = previewCount(scene);
  const settings = view.page.kind === 'settings';
  const panelOn = mode === 'panel' && !settings;
  const settingsOn = mode === 'panel' && settings;
  // Each list starts at the corner. The DOM has the order of the screen, so that Tab goes from left to right.
  const fromCorner = (items: ReactNode[]) => (right ? [...items].reverse() : items);

  function leaveSettings(): void {
    if (resume !== undefined) act.pickInstance(resume);
    else act.back();
  }

  function togglePanel(): void {
    if (panelOn) act.setPopover('none');
    else if (settings) leaveSettings();
    else act.setPopover(undefined);
  }

  function toggleSettings(): void {
    if (!settingsOn) {
      act.openSettings();

      return;
    }

    leaveSettings();
    act.setPopover('none');
  }

  function toggleOpen(): void {
    act.setOpen(!open);

    // The store opens on the list when the overlay was closed from the settings.
    if (!open && resume !== undefined && view.page.kind !== 'machine') act.pickInstance(resume);
  }

  const tools = (
    <div key="tools" className={s.tools} inert={!open}>
      <Tool
        id="pick"
        name="Pick a machine"
        Icon={CursorIcon}
        on={mode === 'pick'}
        accent
        force={forced(view, 'tool:pick')}
        onClick={() => act.setPopover(mode === 'pick' ? 'none' : 'pick')}
      />
      <Tool id="panel" name="Machines" Icon={SwitchIcon} on={panelOn} dot={count > 0 && !panelOn} force={forced(view, 'tool:panel')} onClick={togglePanel} />
      <Tool id="settings" name="Settings" Icon={GearIcon} on={settingsOn} force={forced(view, 'settings')} onClick={toggleSettings} />
      <Tool id="docs" name="Documentation" Icon={GlobeIcon} href={DOCS_URL} force={forced(view, 'tool:docs')} />
    </div>
  );

  const corner = (
    <CornerButton key="corner" open={open} count={count} force={forced(view, open ? 'close' : 'launcher')} onClick={toggleOpen} />
  );

  const at = (id: ToolId) => ({ [right ? 'right' : 'left']: toolCenter(id, right) });
  const shown = (id: ToolId) => view.tooltip === `tool:${id}` && !dragging;
  // The specimens name the tooltip of the tile `launcher`, and the one of Close `close`.
  const cornerShown = shown('corner') || view.tooltip === (open ? 'close' : 'launcher');

  return (
    <div className={s.barHost} data-open={open || undefined}>
      <div className={s.bar} data-dragging={dragging || undefined} {...handlers}>
        {fromCorner([corner, <span key="divider" className={s.divider} />, tools])}
      </div>
      {open ? (
        <>
          <Tip label="Pick a machine in the app" side="away" open={shown('pick')} style={at('pick')} />
          <Tip label={panelOn ? 'Hide the panel' : 'Machines'} keys={scene.shortcut} side="away" open={shown('panel')} style={at('panel')} />
          <Tip label="Settings" side="away" open={shown('settings') || view.tooltip === 'settings'} style={at('settings')} />
          <Tip label="Documentation" side="away" open={shown('docs')} style={at('docs')} />
          <Tip label="Close" side="away" align={right ? 'end' : 'start'} open={cornerShown} />
        </>
      ) : (
        <Tip label={count > 0 ? `Kotick, ${count} preview${count === 1 ? '' : 's'}` : 'Kotick'} keys={scene.shortcut} side={right ? 'left' : 'right'} open={cornerShown} />
      )}
    </div>
  );
}
