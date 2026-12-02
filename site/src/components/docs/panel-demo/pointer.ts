// The emulated pointer of a panel demo. It moves the cursor and sends DOM events to the real overlay and the app.

import { ACTIVE_ATTRIBUTE, HOVER_ATTRIBUTE, mirrorHoverStyles } from './hover-styles';
import { describeTarget, type StagePoint, type Step, type Target } from './script';

/** The parts of the stage that the pointer works on. */
export interface Scene {
  stage: HTMLElement;
  app: HTMLElement;
  cursor: HTMLElement;
  /** The shadow root of the overlay of the current scene, or null before it mounts. */
  panel(): ShadowRoot | null;
  signal: AbortSignal;
  /** The player divides each wait and each travel time by this number. */
  speed(): number;
  /** False with reduced motion: the cursor jumps, with no transition. */
  motion(): boolean;
}

export class MissingTargetError extends Error {}

const STABLE_TIMEOUT_MS = 2000;
const PRESS_MS = 120;

export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);

      return;
    }

    const done = () => {
      signal.removeEventListener('abort', abort);
      resolve();
    };

    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };

    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}

function nextFrame(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);

      return;
    }

    const abort = () => {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    };

    const frame = requestAnimationFrame(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    });

    signal.addEventListener('abort', abort, { once: true });
  });
}

type Box = { x: number; y: number; width: number; height: number };

const sameBox = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

const centerOf = (box: Box) => ({ clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });

export function createPointer(scene: Scene) {
  const { signal } = scene;
  /** The cursor position in the logical px of the stage. */
  let at = { x: 0, y: 0 };
  let hovered: { element: Element; root: Node } | undefined;

  const pause = (ms: number) => sleep(ms / scene.speed(), signal);

  /** The ratio of the drawn size of the stage to its logical size. */
  function scale(): number {
    return scene.stage.getBoundingClientRect().width / scene.stage.offsetWidth || 1;
  }

  function rootOf(target: Target): ParentNode | null {
    return target.in === 'panel' ? scene.panel() : scene.app;
  }

  function find(target: Target): Element | null {
    const root = rootOf(target);

    if (!root) return null;

    if (target.text === undefined) return root.querySelector(target.selector);

    return Array.from(root.querySelectorAll(target.selector)).find((element) => element.textContent?.trim() === target.text) ?? null;
  }

  /**
   * Scrolls the scroll area of the panel that hides a part of the target, as a reader does with the wheel.
   * It scrolls only that element, never the page. It returns false when the target shows already.
   */
  function reveal(element: Element, box: DOMRect): boolean {
    for (let node = element.parentElement; node && node !== scene.app; node = node.parentElement) {
      const overflow = getComputedStyle(node).overflowY;

      if ((overflow !== 'auto' && overflow !== 'scroll') || node.scrollHeight <= node.clientHeight) continue;
      const area = node.getBoundingClientRect();
      // The overlay is drawn at a different scale than the stage, so the area gives its own.
      const ratio = area.height / node.offsetHeight || 1;
      const margin = 8 * ratio;
      const delta = box.top < area.top ? box.top - area.top - margin : box.bottom > area.bottom ? box.bottom - area.bottom + margin : 0;

      if (delta === 0) return false;
      node.scrollBy({ top: delta / ratio, behavior: scene.motion() ? 'smooth' : 'instant' });

      return true;
    }

    return false;
  }

  /** Waits until the target exists and its box is the same on two animation frames. A panel grows and moves in. */
  async function resolve(target: Target): Promise<{ element: Element; box: DOMRect }> {
    const panel = scene.panel();

    if (target.in === 'panel' && panel) mirrorHoverStyles(panel);
    const deadline = performance.now() + STABLE_TIMEOUT_MS;
    let previous: DOMRect | undefined;

    for (;;) {
      const element = find(target);
      const box = element?.getBoundingClientRect();

      if (element && box && box.width > 0 && previous && sameBox(box, previous)) {
        if (!reveal(element, box)) return { element, box };
        previous = undefined;
      } else {
        previous = box && box.width > 0 ? box : undefined;
      }

      if (performance.now() > deadline) throw new MissingTargetError(`No stable ${describeTarget(target)}`);
      await nextFrame(signal);
    }
  }

  function toStage(clientX: number, clientY: number) {
    const stage = scene.stage.getBoundingClientRect();
    const ratio = scale();

    return { x: (clientX - stage.x) / ratio, y: (clientY - stage.y) / ratio };
  }

  function place(point: { x: number; y: number }, duration: number): void {
    at = point;
    scene.cursor.style.transition = duration > 0 ? `transform ${duration}ms ease-in-out` : 'none';
    scene.cursor.style.transform = `translate(${point.x}px, ${point.y}px)`;
  }

  /** Moves the cursor to a point of the stage, in a time that grows with the distance. */
  async function travel(point: { x: number; y: number }): Promise<void> {
    const distance = Math.hypot(point.x - at.x, point.y - at.y);

    if (!scene.motion() || distance < 1) {
      place(point, 0);

      return;
    }

    const duration = Math.min(900, Math.max(300, 300 + distance * 1.5)) / scene.speed();
    place(point, duration);
    await sleep(duration, signal);
  }

  function pointerEvent(type: string, point: { clientX: number; clientY: number }, init: PointerEventInit = {}): PointerEvent {
    return new PointerEvent(type, {
      bubbles: true,
      composed: true,
      cancelable: true,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      buttons: 0,
      ...point,
      ...init,
    });
  }

  function mouseEvent(type: string, point: { clientX: number; clientY: number }): MouseEvent {
    return new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, button: 0, ...point });
  }

  function setOnPath(element: Element, root: Node, attribute: string, on: boolean): void {
    for (let node: Element | null = element; node && node !== root; node = node.parentElement) {
      node.toggleAttribute(attribute, on);
    }
  }

  function hover(element: Element, point: { clientX: number; clientY: number }): void {
    const root = element.getRootNode() === document ? scene.app : element.getRootNode();
    hovered = { element, root };
    setOnPath(element, root, HOVER_ATTRIBUTE, true);
    element.dispatchEvent(pointerEvent('pointerover', point));
  }

  /** The `relatedTarget` is the stage, outside the root of the overlay, so a tooltip never stays open. */
  function unhover(): void {
    if (!hovered) return;
    const { element, root } = hovered;
    hovered = undefined;
    setOnPath(element, root, HOVER_ATTRIBUTE, false);
    element.dispatchEvent(pointerEvent('pointerout', { clientX: 0, clientY: 0 }, { relatedTarget: scene.stage }));
  }

  async function arrive(target: Target): Promise<{ element: Element; point: { clientX: number; clientY: number } }> {
    const { element, box } = await resolve(target);
    unhover();
    const point = centerOf(box);
    await travel(toStage(point.clientX, point.clientY));
    hover(element, point);

    return { element, point };
  }

  async function press(element: Element, act: () => void): Promise<void> {
    const root = hovered?.element === element ? hovered.root : element.getRootNode();
    setOnPath(element, root, ACTIVE_ATTRIBUTE, true);
    scene.cursor.dataset.pressed = '';
    await pause(PRESS_MS);
    act();
    setOnPath(element, root, ACTIVE_ATTRIBUTE, false);
    delete scene.cursor.dataset.pressed;
  }

  function click(element: Element, point: { clientX: number; clientY: number }): void {
    element.dispatchEvent(pointerEvent('pointerdown', point, { buttons: 1 }));
    element.dispatchEvent(pointerEvent('pointerup', point));
    element.dispatchEvent(mouseEvent('click', point));
  }

  /** The pick layer reads `elementsFromPoint`, which skips an inert app, so the app is not inert during the step. */
  async function withLiveApp<T>(run: () => Promise<T>): Promise<T> {
    scene.app.inert = false;

    try {
      return await run();
    } finally {
      scene.app.inert = true;
    }
  }

  async function point(step: Extract<Step, { do: 'point' | 'pick' }>): Promise<void> {
    await withLiveApp(async () => {
      const { point: spot } = await arrive(step.at);
      const { element: layer } = await resolve(step.through);
      layer.dispatchEvent(pointerEvent('pointermove', spot));

      if (step.do === 'pick') {
        await pause(400);
        await press(layer, () => layer.dispatchEvent(mouseEvent('click', spot)));
      }
    });
  }

  async function drag(step: Extract<Step, { do: 'drag' }>): Promise<void> {
    const { element: bar, point: from } = await arrive(step.from);
    unhover();
    const stage = scene.stage.getBoundingClientRect();
    const to = { clientX: stage.x + step.to.x * stage.width, clientY: stage.y + step.to.y * stage.height };
    // A script-made pointer is not active, so the browser refuses to capture it.
    // The drag listens on window, so it does not need the capture.
    const capture = { setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false };
    Object.assign(bar, capture);
    bar.dispatchEvent(pointerEvent('pointerdown', from, { buttons: 1 }));

    try {
      const frames = scene.motion() ? Math.max(1, Math.round(36 / scene.speed())) : 1;

      for (let frame = 1; frame <= frames; frame++) {
        const t = frame / frames;
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const spot = { clientX: from.clientX + (to.clientX - from.clientX) * eased, clientY: from.clientY + (to.clientY - from.clientY) * eased };
        place(toStage(spot.clientX, spot.clientY), 0);
        window.dispatchEvent(pointerEvent('pointermove', spot, { buttons: 1 }));
        await nextFrame(signal);
      }

      window.dispatchEvent(pointerEvent('pointerup', to));
    } finally {
      for (const name of Object.keys(capture)) Reflect.deleteProperty(bar, name);
    }
  }

  async function choose(step: Extract<Step, { do: 'choose' }>): Promise<void> {
    const { element } = await arrive(step.on);

    if (!(element instanceof HTMLSelectElement)) throw new MissingTargetError(`${describeTarget(step.on)} is not a select`);
    // A native menu cannot open from a script, so the press sets the value at once.
    await press(element, () => {
      element.value = step.value;
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  return {
    /** Puts the cursor at a point of the stage with no travel. */
    rest(point: StagePoint): void {
      unhover();
      place({ x: point.x * scene.stage.offsetWidth, y: point.y * scene.stage.offsetHeight }, 0);
    },
    unhover,
    find,
    resolve,
    async run(step: Step): Promise<void> {
      switch (step.do) {
        case 'move':
          await arrive(step.to);

          return;
        case 'click': {
          const { element, point: spot } = await arrive(step.on);
          await pause(150);
          await press(element, () => click(element, spot));

          return;
        }

        case 'point':
        case 'pick':
          await point(step);

          return;
        case 'choose':
          await choose(step);

          return;
        case 'drag':
          await drag(step);

          return;
        case 'wait':
          await pause(step.ms);

          return;
      }
    },
    /** Runs a step of the setup: the same events, with no travel and no waits. */
    async apply(step: Step): Promise<void> {
      if (step.do === 'wait') return;

      if (step.do === 'click') {
        const { element, box } = await resolve(step.on);
        click(element, centerOf(box));

        return;
      }

      throw new Error(`A setup step cannot ${step.do}.`);
    },
  };
}

export type Pointer = ReturnType<typeof createPointer>;
