import type { Box } from './snap';

/**
 * The ratio of the drawn size of an element to its layout size.
 * It is not 1 when an ancestor has a transform, such as a docs figure that scales the overlay.
 * Client px divided by this ratio are CSS px of the element.
 */
export function scaleOf(element: HTMLElement): number {
  const layout = element.offsetWidth;
  const drawn = element.getBoundingClientRect().width;

  // jsdom and a hidden element have no layout size, and an element at `scale(0)` has no drawn size.
  return layout > 0 && drawn > 0 ? drawn / layout : 1;
}

/** A box in client px, as CSS px of `element` from its top left corner. */
export function boxIn(element: HTMLElement, box: DOMRectReadOnly): Box {
  const area = element.getBoundingClientRect();
  const scale = scaleOf(element);

  return { x: (box.x - area.x) / scale, y: (box.y - area.y) / scale, width: box.width / scale, height: box.height / scale };
}

/**
 * Scrolls the area by the least distance that shows the item, as `scrollIntoView({ block: 'nearest' })` does.
 * It scrolls only the area. `scrollIntoView` also scrolls each ancestor, such as the page around a docs figure.
 */
export function scrollIntoArea(area: HTMLElement, item: Element): void {
  const box = item.getBoundingClientRect();
  const frame = area.getBoundingClientRect();
  const above = box.top - frame.top;
  const below = box.bottom - frame.bottom;
  const delta = above < 0 ? above : below > 0 ? Math.min(below, above) : 0;

  if (delta !== 0) {
    area.scrollTop += delta / scaleOf(area);
  }
}
