import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePresence } from '../hooks/use-presence';
import { useIsomorphicLayoutEffect } from '../shared-hooks/use-isomorphic-layout-effect';
import { besidePlace, besideSide } from '../utils/beside';
import type { PanelAnchor, Place } from '../utils/beside';
import type { PanelPage } from '../utils/model';
import { boxOf } from '../utils/owner';
import { boxIn } from '../utils/scale';
import { isHTMLElement } from '../utils/shortcut';

/** The width of a panel in styles.css, for a root whose style gives no `--panel-width`. */
const PANEL_WIDTH = 320;

/**
 * The anchor of the machines panel that a pick opens: the side of the component where the panel fits.
 * Undefined when the component shows nothing or the panel fits on neither side, so the panel opens at the toolbar.
 */
export function anchorOf(root: HTMLElement | null, key: string, nodes: () => ReadonlyArray<Element>): PanelAnchor | undefined {
  const box = boxOf(nodes());

  if (!root || !box) {
    return undefined;
  }

  const panelWidth = Number.parseFloat(getComputedStyle(root).getPropertyValue('--panel-width')) || PANEL_WIDTH;
  const side = besideSide(boxIn(root, box), root.offsetWidth, panelWidth);

  return side === undefined ? undefined : { key, nodes, side };
}

type RenderPanel = (page: PanelPage, presence: ReturnType<typeof usePresence>) => ReactNode;

interface BesideProps {
  /** The anchor of the panel that shows beside a component. Undefined when no panel shows beside a component. */
  anchor: PanelAnchor | undefined;
  /** The page of the machines panel. */
  page: PanelPage;
  render: RenderPanel;
}

interface SidePanelEntry {
  /** A new pick of the same instance gets a new anchor, so the id is unique to the anchor, not to the instance. */
  id: number;
  anchor: PanelAnchor;
}

/**
 * Holds the machines panel beside the component that a pick opened it from, and the earlier panels during their exit.
 * A pick of another component closes the panel at its own place, and at the same time opens a new panel beside the other component.
 */
export function Beside({ anchor, page, render }: BesideProps) {
  const [entries, setEntries] = useState<{ next: number; list: ReadonlyArray<SidePanelEntry> }>({ next: 0, list: [] });

  if (anchor && !entries.list.some((entry) => entry.anchor === anchor)) {
    setEntries({ next: entries.next + 1, list: [...entries.list, { id: entries.next, anchor }] });
  }

  const drop = useCallback((id: number) => {
    setEntries((current) => ({ ...current, list: current.list.filter((entry) => entry.id !== id) }));
  }, []);

  return (
    <>
      {entries.list.map((entry) => (
        <SidePanel key={entry.id} entry={entry} open={entry.anchor === anchor} page={page} render={render} onGone={drop} />
      ))}
    </>
  );
}

interface SidePanelProps {
  entry: SidePanelEntry;
  open: boolean;
  page: PanelPage;
  render: RenderPanel;
  /** Called when the exit of the panel ends. */
  onGone: (id: number) => void;
}

/**
 * One panel beside its component. On each frame it measures the component again, so the panel follows a scroll, a resize
 * and a render of the component. When the component shows nothing, the panel stays where it was.
 */
function SidePanel({ entry, open, page, render, onGone }: SidePanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const presence = usePresence(open, page);
  const { id, anchor } = entry;
  const gone = presence.shown === undefined;

  useEffect(() => {
    if (gone) {
      onGone(id);
    }
  }, [gone, id, onGone]);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    // `left` and `top` are relative to the offset parent, which is the root of the overlay.
    const root = element?.offsetParent ?? null;

    if (!element || !isHTMLElement(root)) {
      return;
    }

    let frame = 0;
    // The place that the style of this element has.
    let placed: Place | undefined;

    const measure = (): Place | undefined => {
      const box = boxOf(anchor.nodes());

      if (!box) {
        return undefined;
      }

      const frameSize = { width: root.offsetWidth, height: root.offsetHeight };
      const panelSize = { width: element.offsetWidth, height: element.offsetHeight };

      return besidePlace(boxIn(root, box), anchor.side, frameSize, panelSize);
    };

    const follow = (): void => {
      const next = measure();

      if (next && (next.left !== placed?.left || next.top !== placed?.top)) {
        element.style.left = `${next.left}px`;
        element.style.top = `${next.top}px`;
        placed = next;
      }

      frame = requestAnimationFrame(follow);
    };

    // Before the first paint, so the panel never shows away from its component.
    follow();

    return () => cancelAnimationFrame(frame);
  }, [anchor]);

  if (presence.shown === undefined) {
    return null;
  }

  return (
    <div ref={ref} className="beside" data-part="beside" data-side={anchor.side}>
      {render(presence.shown, presence)}
    </div>
  );
}
