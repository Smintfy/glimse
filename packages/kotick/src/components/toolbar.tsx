import { useId, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import { DOCS_URL } from '../utils/docs';
import { isPick, type Control, type Shell } from '../utils/model';
import { CloseIcon, CursorIcon, GearIcon, GlobeIcon, SealIcon, SwitchIcon } from './icons';
import { Tip } from './tip';

type ToolId = Control | 'docs';

/** The tools in the order of the screen, from left to right. Only the corner button changes its end with the corner. */
const TOOLS_IN_ORDER: readonly ToolId[] = ['pick', 'machines', 'settings', 'docs'];

/** The distance from the corner end of the toolbar to the center of the corner button, and to the center of the tool next to it. */
const CORNER_CENTER = 20;
const FIRST_TOOL_CENTER = 57;

/** The distance between the centers of two tools: a 32px button and a 2px gap. */
const TOOL_PITCH = 34;

/**
 * The distance from the corner end of the toolbar to the center of a control, in px. A tooltip of the toolbar opens there.
 * In a right corner the last tool is next to the corner button. In a left corner the first tool is.
 */
function toolCenter(id: ToolId, right: boolean): number {
  if (id === 'corner') return CORNER_CENTER;
  const index = TOOLS_IN_ORDER.indexOf(id);

  return FIRST_TOOL_CENTER + (right ? TOOLS_IN_ORDER.length - 1 - index : index) * TOOL_PITCH;
}

interface ToolbarProps {
  shell: Shell;
  /** The toolbar is in a right corner. */
  right: boolean;
  /** The number of instances with a preview. */
  previews: number;
  /** Undefined while the shortcut is off. */
  shortcutLabel: string | undefined;
  /** The id of the panel, while the panel shows. */
  panelId: string | undefined;
  dragging: boolean;
  /** The pointer handlers of the drag to a corner. */
  handlers: HTMLAttributes<HTMLDivElement>;
  onPress(control: Exclude<Control, 'pick'>): void;
  /** Starts or ends a pick. Undefined on the tile, which has no pick. */
  onPick: (() => void) | undefined;
}

export function Toolbar({ shell, right, previews, shortcutLabel, panelId, dragging, handlers, onPress, onPick }: ToolbarProps) {
  const open = shell !== 'tile';
  const toolsRef = useRef<HTMLDivElement>(null);
  const cornerTipId = useId();

  // React 18 has no inert prop, so the attribute is set on the element.
  useIsomorphicLayoutEffect(() => {
    toolsRef.current?.toggleAttribute('inert', !open);
  }, [open]);

  const count = previews === 0 ? 'Kotick' : `Kotick, ${previews} preview${previews === 1 ? '' : 's'}`;

  const corner = (
    <button
      key="corner"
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
        <SealIcon />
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
        {previews > 0 && open && shell !== 'panel' && <span className="tool-dot" data-part="dot" />}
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

  // Each list starts at the corner. The DOM has the order of the screen, so that Tab goes from left to right.
  const fromCorner = (items: ReactNode[]) => (right ? items.reverse() : items);
  const at = (id: ToolId) => ({ [right ? 'right' : 'left']: toolCenter(id, right) });

  return (
    <div className="bar-host" data-open={open || undefined}>
      <div className="bar" data-part="toolbar" data-dragging={dragging || undefined} {...handlers}>
        {fromCorner([corner, <span key="divider" className="divider" />, tools])}
      </div>
      {open ? (
        <>
          <Tip target="pick" label="Pick a machine in the app" side="away" style={at('pick')} />
          <Tip target="machines" label={shell === 'panel' ? 'Hide the panel' : 'Machines'} side="away" style={at('machines')} />
          <Tip target="settings" label="Settings" side="away" style={at('settings')} />
          <Tip target="docs" label="Documentation" side="away" style={at('docs')} />
          <Tip id={cornerTipId} target="corner" label="Close" keys={shortcutLabel} side="away" align={right ? 'end' : 'start'} />
        </>
      ) : (
        <Tip id={cornerTipId} target="corner" label={count} keys={shortcutLabel} side={right ? 'left' : 'right'} />
      )}
    </div>
  );
}
