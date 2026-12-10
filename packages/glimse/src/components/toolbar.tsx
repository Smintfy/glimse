import { useId, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import type { Position } from '../types';
import { DOCS_URL } from '../utils/docs';
import { isPick, panelOf } from '../utils/model';
import type { Control, Shell } from '../utils/model';
import { layoutOf } from '../utils/position';
import type { Layout } from '../utils/position';
import { CloseIcon, CursorIcon, GearIcon, GlimseIcon, GlobeIcon, SwitchIcon } from './icons';
import { Tip } from './tip';

type ToolId = Control | 'docs';

/** The tools in the order of the screen, from left to right, or from top to bottom. Only the corner button changes its end with the position. */
const TOOLS_IN_ORDER: ReadonlyArray<ToolId> = ['pick', 'machines', 'settings', 'docs'];

/** The distance from the corner end of the toolbar to the center of the corner button, and to the center of the tool next to it. */
const CORNER_CENTER = 20;
const FIRST_TOOL_CENTER = 57;

/** The distance between the centers of two tools: a 32px button and a 2px gap. */
const TOOL_PITCH = 34;

/**
 * The distance from the corner end of the toolbar to the center of a control, in px. A tooltip of the toolbar opens there.
 * With the corner button at the left end, the first tool is next to it. At the other ends, the last tool is.
 */
function toolCenter(id: ToolId, end: Layout['end']): number {
  if (id === 'corner') {
    return CORNER_CENTER;
  }

  const index = TOOLS_IN_ORDER.indexOf(id);

  return FIRST_TOOL_CENTER + (end === 'left' ? index : TOOLS_IN_ORDER.length - 1 - index) * TOOL_PITCH;
}

interface ToolbarProps {
  shell: Shell;
  position: Position;
  /** The number of instances with a preview. */
  previews: number;
  /** Undefined while the shortcut is off. */
  shortcutLabel: string | undefined;
  /** The id of the panel, while the panel shows. */
  panelId: string | undefined;
  dragging: boolean;
  /** From the start of a drag until the toolbar rests at its position. */
  moving: boolean;
  /** The pointer handlers of the drag to a new position. */
  handlers: HTMLAttributes<HTMLDivElement>;
  onPress: (control: Exclude<Control, 'pick'>) => void;
  /** Starts or ends a pick. Undefined on the tile, which has no pick. */
  onPick: (() => void) | undefined;
}

export function Toolbar({ shell, position, previews, shortcutLabel, panelId, dragging, moving, handlers, onPress, onPick }: ToolbarProps) {
  const open = shell !== 'tile';
  const toolsRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLButtonElement>(null);
  const cornerTipId = useId();

  // React 18 has no inert prop, so the attribute is set on the element.
  useIsomorphicLayoutEffect(() => {
    const tools = toolsRef.current;

    if (!tools) {
      return;
    }

    // A tool that turns inert loses its focus to <body>, so the focus goes to the corner button first.
    if (!open && tools.matches(':focus-within')) {
      cornerRef.current?.focus();
    }

    tools.toggleAttribute('inert', !open);
  }, [open]);

  const count = previews === 0 ? 'Glimse' : `Glimse, ${previews} preview${previews === 1 ? '' : 's'}`;

  const corner = (
    <button
      key="corner"
      ref={cornerRef}
      type="button"
      className="tool corner"
      // The name stays the same while the toolbar is open, and aria-expanded says that it is open.
      aria-label={previews === 0 ? count : `${count} active`}
      aria-expanded={open}
      aria-controls={panelId}
      aria-describedby={cornerTipId}
      data-tool="corner"
      data-tip="corner"
      onClick={() => onPress('corner')}
    >
      <span className="swap" data-on={!open || undefined}>
        <GlimseIcon />
      </span>
      <span className="swap" data-on={open || undefined}>
        <CloseIcon />
      </span>
      {previews > 0 && !open && <span className="tool-dot" data-part="dot" />}
    </button>
  );

  const tools = (
    <div key="tools" ref={toolsRef} className="tools">
      <button
        type="button"
        className="tool"
        aria-label="Pick a machine"
        aria-pressed={isPick(shell)}
        data-tool="pick"
        data-tip="pick"
        data-accent=""
        onClick={onPick}
      >
        <CursorIcon />
      </button>
      <button
        type="button"
        className="tool"
        aria-label="Machines"
        aria-pressed={shell === 'panel'}
        data-tool="machines"
        data-tip="machines"
        onClick={() => onPress('machines')}
      >
        <SwitchIcon />
        {/* A preview is on, and the panel does not show its machine. */}
        {previews > 0 && open && panelOf(shell) !== 'machines' && <span className="tool-dot" data-part="dot" />}
      </button>
      <button
        type="button"
        className="tool"
        aria-label="Settings"
        aria-pressed={shell === 'settings'}
        data-tool="settings"
        data-tip="settings"
        onClick={() => onPress('settings')}
      >
        <GearIcon />
      </button>
      <a
        className="tool"
        href={DOCS_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Documentation"
        data-tip="docs"
        draggable={false}
      >
        <GlobeIcon />
      </a>
    </div>
  );

  const { end, horizontal } = layoutOf(position);
  // The tile has its tooltip on the side away from the nearer side edge of the window.
  const tileTipSide = horizontal === 'left' ? 'right' : 'left';
  // Each list starts at the corner. The DOM has the order of the screen, so that Tab goes from left to right, or from top to bottom.
  const fromCorner = (items: Array<ReactNode>) => (end === 'left' ? items : items.reverse());
  const at = (id: ToolId) => ({ [end]: toolCenter(id, end) });

  return (
    <div className="bar-host" data-open={open || undefined}>
      <div className="bar" data-part="toolbar" data-dragging={dragging || undefined} data-moving={moving || undefined} {...handlers}>
        {fromCorner([corner, <span key="divider" className="divider" />, tools])}
      </div>
      {open ? (
        <>
          {/* A horizontal bar has Pick near its left end and, when its corner is on the left, Documentation at its right end.
              A centered tooltip of these tools can pass the edge of the window, so it starts or ends at the end of the bar. */}
          {end === 'bottom' ? (
            <Tip target="pick" label="Pick a machine in the app" side="away" style={at('pick')} />
          ) : (
            <Tip target="pick" label="Pick a machine in the app" side="away" align="start" />
          )}
          <Tip target="machines" label={shell === 'panel' ? 'Hide the panel' : 'Machines'} side="away" style={at('machines')} />
          <Tip target="settings" label="Settings" side="away" style={at('settings')} />
          {end === 'left' ? (
            <Tip target="docs" label="Documentation" side="away" align="end" />
          ) : (
            <Tip target="docs" label="Documentation" side="away" style={at('docs')} />
          )}
          {end === 'bottom' ? (
            <Tip id={cornerTipId} target="corner" label="Close" keys={shortcutLabel} side="away" style={at('corner')} />
          ) : (
            <Tip id={cornerTipId} target="corner" label="Close" keys={shortcutLabel} side="away" align={end === 'right' ? 'end' : 'start'} />
          )}
        </>
      ) : (
        <Tip id={cornerTipId} target="corner" label={count} keys={shortcutLabel} side={tileTipSide} />
      )}
    </div>
  );
}
