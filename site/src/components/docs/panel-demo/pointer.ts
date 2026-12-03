// The emulated pointer of a panel demo. It moves the cursor and sends DOM events to the real overlay and the app.

import { ACTIVE_ATTRIBUTE, HOVER_ATTRIBUTE, mirrorHoverStyles } from './hover-styles';
import { dwell, landing, type Motion, plan, type Point, type Random, seeded } from './motion';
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
  /** False with reduced motion: the cursor jumps. */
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

/** The size of the tile, the target of a drag, in the px of the stage. */
const DRAG_TARGET = 40;

/**
 * Each pointer gets an id of its own, as each real pointer does. The drag of the tile listens on window and follows
 * one pointer id, so it ignores the reader's mouse (id 1) and the other demos of the page.
 */
let lastPointerId = 1000;

export function createPointer(scene: Scene) {
  const { signal } = scene;
  const pointerId = ++lastPointerId;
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

  function place(point: Point): void {
    at = point;
    scene.cursor.style.transform = `translate(${point.x}px, ${point.y}px)`;
  }

  /** Plays a motion on animation frames, and calls `each` with each point of the stage that it places. */
  async function animate(motion: Motion, each?: (point: Point) => void): Promise<void> {
    const duration = motion.duration / scene.speed();
    const start = performance.now();

    for (let u = 0; u < 1; ) {
      await nextFrame(signal);
      u = duration > 0 ? Math.min(1, (performance.now() - start) / duration) : 1;
      const point = motion.at(u);
      place(point);
      each?.(point);
    }
  }

  /** Moves the cursor to a point of the stage, toward a target of `size` px. */
  async function travel(point: Point, size: number, random: Random): Promise<void> {
    if (!scene.motion()) {
      place(point);

      return;
    }

    await animate(plan(at, point, size, random));
  }

  function pointerEvent(type: string, point: { clientX: number; clientY: number }, init: PointerEventInit = {}): PointerEvent {
    return new PointerEvent(type, {
      bubbles: true,
      composed: true,
      cancelable: true,
      pointerId,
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

  async function arrive(target: Target, random: Random): Promise<{ element: Element; point: { clientX: number; clientY: number } }> {
    const { element, box } = await resolve(target);
    unhover();
    const spot = landing(box, random);
    const end = toStage(spot.x, spot.y);
    await travel(end, Math.min(box.width, box.height) / scale(), random);
    // The reader can scroll the page during the travel, so the client point comes from the stage point after it.
    const stage = scene.stage.getBoundingClientRect();
    const ratio = scale();
    const point = { clientX: stage.x + end.x * ratio, clientY: stage.y + end.y * ratio };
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

  async function point(step: Extract<Step, { do: 'point' | 'pick' }>, random: Random): Promise<void> {
    await withLiveApp(async () => {
      const { point: spot } = await arrive(step.at, random);
      const { element: layer } = await resolve(step.through);
      layer.dispatchEvent(pointerEvent('pointermove', spot));

      if (step.do === 'pick') {
        await pause(400);
        await press(layer, () => layer.dispatchEvent(mouseEvent('click', spot)));
      }
    });
  }

  async function drag(step: Extract<Step, { do: 'drag' }>, random: Random): Promise<void> {
    const { element: bar, point: from } = await arrive(step.from, random);
    unhover();
    const stage = scene.stage.getBoundingClientRect();
    const to = { clientX: stage.x + step.to.x * stage.width, clientY: stage.y + step.to.y * stage.height };
    // A script-made pointer is not active, so the browser refuses to capture it.
    // The drag listens on window, so it does not need the capture.
    const capture = { setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false };
    Object.assign(bar, capture);
    bar.dispatchEvent(pointerEvent('pointerdown', from, { buttons: 1 }));

    try {
      const origin = scene.stage.getBoundingClientRect();
      const ratio = scale();
      const end = toStage(to.clientX, to.clientY);
      // The same arc and speed as a travel, with no overshoot, which would read as a shake of the tile.
      const motion = scene.motion() ? plan(at, end, DRAG_TARGET, random, { overshoot: false }) : { duration: 0, at: () => end };
      await animate(motion, (point) => {
        const spot = { clientX: origin.x + point.x * ratio, clientY: origin.y + point.y * ratio };
        window.dispatchEvent(pointerEvent('pointermove', spot, { buttons: 1 }));
      });

      window.dispatchEvent(pointerEvent('pointerup', to));
    } finally {
      for (const name of Object.keys(capture)) Reflect.deleteProperty(bar, name);
    }
  }

  async function choose(step: Extract<Step, { do: 'choose' }>, random: Random): Promise<void> {
    const { element } = await arrive(step.on, random);

    if (!(element instanceof HTMLSelectElement)) throw new MissingTargetError(`${describeTarget(step.on)} is not a select`);
    const { option } = step;
    const value = 'value' in option ? option.value : element.options[option.index]?.value;

    if (value === undefined) throw new MissingTargetError(`${describeTarget(step.on)} has no such option`);
    // A native menu cannot open from a script, so the press sets the value at once.
    await press(element, () => {
      element.value = value;
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  return {
    /** Puts the cursor at a point of the stage with no travel. */
    rest(point: StagePoint): void {
      unhover();
      place({ x: point.x * scene.stage.offsetWidth, y: point.y * scene.stage.offsetHeight });
    },
    unhover,
    find,
    resolve,
    /** Runs a step. The seed gives the step the same path, landing and dwell on each loop. */
    async run(step: Step, seed: string): Promise<void> {
      const random = seeded(seed);

      switch (step.do) {
        case 'move':
          await arrive(step.to, random);

          return;
        case 'click': {
          const { element, point: spot } = await arrive(step.on, random);
          await pause(dwell(random));
          await press(element, () => click(element, spot));

          return;
        }

        case 'point':
        case 'pick':
          await point(step, random);

          return;
        case 'choose':
          await choose(step, random);

          return;
        case 'drag':
          await drag(step, random);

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
