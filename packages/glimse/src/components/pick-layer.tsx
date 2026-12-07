import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { useLatest } from '../hooks/use-latest';
import type { OverlayHost } from '../utils/host';
import type { InstanceEntry, PickEnd } from '../utils/model';
import { boxOf, findOwner } from '../utils/owner';
import { scaleOf } from '../utils/scale';

/** The height of the name over the frame and its 4px gap. Under it, the name goes below the frame. */
const NAME_SPACE = 24;

/** The space between the component and the frame, so the ring of the frame does not cover the edge of the component. */
const FRAME_GAP = 4;

interface Hit {
  entry: InstanceEntry;
  nodes(): readonly Element[];
  frame: Frame | undefined;
}

/** The box of the component and its gap in the CSS px of the layer, cut to the layer, and the side of the frame where its name has room. */
interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
  side: 'above' | 'below' | 'inside';
}

interface PickLayerProps {
  host: OverlayHost;
  /** The instance with this id, if the registry has it. */
  find(instanceId: string): InstanceEntry | undefined;
  /** `nodes` gives the elements of the component that owns the instance, found again on each call. */
  onPick(entry: InstanceEntry, nodes: () => readonly Element[]): void;
  /** Ends the pick with no new machine: Esc, or a click that hits no machine. */
  onEnd(end: PickEnd): void;
}

/**
 * Covers the root of the overlay while the Pick tool is on, so the app gets no click and no hover.
 * It frames the component that owns a machine under the pointer, and a click opens that machine.
 */
export function PickLayer({ host, find, onPick, onEnd }: PickLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [hit, setHit] = useState<Hit>();
  const end = useLatest(onEnd);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // Before the overlay's own Esc, which releases the previews.
      event.preventDefault();
      end.current('escape');
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [end]);

  const framed = hit !== undefined;
  useEffect(() => {
    if (!framed) return;
    const follow = (): void => setHit((current) => current && { ...current, frame: frameOf(current.nodes(), layerRef.current) });
    window.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('resize', follow);

    return () => {
      window.removeEventListener('scroll', follow, { capture: true });
      window.removeEventListener('resize', follow);
    };
  }, [framed]);

  function hitAt(event: PointerEvent<HTMLDivElement> | MouseEvent<HTMLDivElement>): Hit | undefined {
    const layer = event.currentTarget;

    for (const element of layer.ownerDocument.elementsFromPoint(event.clientX, event.clientY)) {
      // The page sees the layer as the host of the overlay.
      if (host.host.contains(element)) continue;
      const found = findOwner(element, find);

      if (found) return { entry: found.owner, nodes: found.nodes, frame: frameOf(found.nodes(), layer) };
    }

    return undefined;
  }

  return (
    <div
      ref={layerRef}
      className="pick-layer"
      data-part="pick-layer"
      onPointerMove={(event) => setHit(hitAt(event))}
      onPointerLeave={() => setHit(undefined)}
      // A tap has no move before it, so the click finds its own target.
      onClick={(event) => {
        const found = hitAt(event);

        if (found) onPick(found.entry, found.nodes);
        else onEnd('miss');
      }}
    >
      {hit?.frame && (
        <span
          className="pick-frame"
          data-part="pick-frame"
          data-side={hit.frame.side}
          style={{ left: hit.frame.left, top: hit.frame.top, width: hit.frame.width, height: hit.frame.height }}
        >
          <span className="pick-name" data-part="pick-name">
            {hit.entry.label}
          </span>
        </span>
      )}
    </div>
  );
}

function frameOf(nodes: readonly Element[], layer: HTMLElement | null): Frame | undefined {
  const box = boxOf(nodes);

  if (!box || !layer) return undefined;
  const area = layer.getBoundingClientRect();
  const scale = scaleOf(layer);
  const gap = FRAME_GAP * scale;
  const left = (Math.max(box.left - gap, area.left) - area.left) / scale;
  const top = (Math.max(box.top - gap, area.top) - area.top) / scale;
  const width = (Math.min(box.right + gap, area.right) - area.left) / scale - left;
  const height = (Math.min(box.bottom + gap, area.bottom) - area.top) / scale - top;

  if (width <= 0 || height <= 0) return undefined;
  const room = area.height / scale - top - height;
  const side = top >= NAME_SPACE ? 'above' : room >= NAME_SPACE ? 'below' : 'inside';

  return { left, top, width, height, side };
}
