// The motion of the demo cursor, as a hand on a mouse makes it: a gentle arc, a time that follows Fitts's law,
// a bell-shaped speed and a landing off the center of the target.
// It is pure math. A seed gives the same motion on each loop.

export type Point = { x: number; y: number };

export type Rect = { x: number; y: number; width: number; height: number };

/** A random number in [0, 1). The same seed gives the same numbers. */
export type Random = () => number;

/** mulberry32, seeded with the FNV-1a hash of the text. */
export function seeded(seed: string): Random {
  let state = 2_166_136_261;

  for (let index = 0; index < seed.length; index++) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16_777_619);
  }

  return () => {
    state = (state + 0x6d_2b_79_f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const between = (random: Random, least: number, most: number) => least + (most - least) * random();

const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));

/** A target narrower than this, or not much wider than it is high, is small: the cursor lands near its center. */
const WIDE = 48;

/**
 * The point where the cursor lands in the target, always inside it with a margin.
 * On a row, a reader aims near the label at the left, not at the center.
 */
export function landing(box: Rect, random: Random): Point {
  const wide = box.width >= WIDE && box.width >= 2 * box.height;
  // On a small target, 1.4 px on each axis keeps the point within 2 px of the center.
  const x = wide ? box.x + box.width * between(random, 0.3, 0.6) : box.x + box.width / 2 + between(random, -1.4, 1.4);
  const y = wide ? box.y + box.height * between(random, 0.4, 0.6) : box.y + box.height / 2 + between(random, -1.4, 1.4);
  const marginX = Math.min(4, box.width / 4);
  const marginY = Math.min(4, box.height / 4);

  return {
    x: clamp(x, box.x + marginX, box.x + box.width - marginX),
    y: clamp(y, box.y + marginY, box.y + box.height - marginY),
  };
}

/** The pause between the arrival and the press, in ms. */
export function dwell(random: Random): number {
  return between(random, 90, 220);
}

/** A move from one point to another: its time in ms, and its point at a part `u` of that time. */
export type Motion = { duration: number; at: (u: number) => Point };

const SHORTEST_MS = 200;
const LONGEST_MS = 950;

/** Fitts's law: the time grows with the logarithm of the distance over the size of the target. */
function fitts(distance: number, size: number): number {
  return clamp(30 + 185 * Math.log2(distance / Math.max(size, 8) + 1), SHORTEST_MS, LONGEST_MS);
}

/**
 * The part of the path at a part `u` of the time: a minimum-jerk curve, with the time warped so that the speed peaks
 * before the middle. The cursor starts fast and makes a longer approach.
 */
function progress(u: number): number {
  const tau = u ** 0.8;

  return tau ** 3 * (10 - 15 * tau + 6 * tau ** 2);
}

function bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const a = (1 - t) ** 3;
  const b = 3 * (1 - t) ** 2 * t;
  const c = 3 * (1 - t) * t ** 2;
  const d = t ** 3;

  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

/** A move longer than this goes a few px past the target and comes back. */
const OVERSHOOT_FROM = 320;
const CORRECTION_MS = 110;

/**
 * Plans a move to a target of the given size, in the px of the stage.
 * The arc bends to one side by 10% to 20% of the distance at its control points, more near the start than near the end.
 * The path itself then leaves the straight line by about 6% to 11% of the distance.
 * A short move is almost straight.
 */
export function plan(from: Point, to: Point, size: number, random: Random, options: { overshoot?: boolean } = {}): Motion {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);

  if (distance < 1) {
    return { duration: 0, at: () => to };
  }

  const normal = { x: -dy / distance, y: dx / distance };
  const side = random() < 0.5 ? -1 : 1;
  const bend = side * between(random, 0.1, 0.2) * distance * Math.min(1, distance / 160);
  const over = options.overshoot !== false && distance > OVERSHOOT_FROM ? between(random, 2, 5) : 0;
  const end = { x: to.x + (dx / distance) * over, y: to.y + (dy / distance) * over };
  const p1 = { x: from.x + dx * 0.3 + normal.x * bend, y: from.y + dy * 0.3 + normal.y * bend };
  const p2 = { x: from.x + dx * 0.75 + normal.x * bend * 0.45, y: from.y + dy * 0.75 + normal.y * bend * 0.45 };
  const reach = fitts(distance, size);
  const duration = reach + (over > 0 ? CORRECTION_MS : 0);

  return {
    duration,
    at(u) {
      const time = u * duration;

      if (time <= reach) {
        return bezier(from, p1, p2, end, progress(time / reach));
      }

      const back = progress((time - reach) / CORRECTION_MS);

      return { x: end.x + (to.x - end.x) * back, y: end.y + (to.y - end.y) * back };
    },
  };
}
