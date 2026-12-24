// Intra prediction with HEVC's 35 modes, from the pixels above and to the left of a block.

import { type Plane } from "../../../lib/plane";

export const PLANAR = 0;
export const DC = 1;
/** Modes 2 to 34 copy the neighbors along a direction: 10 from the left, 26 from above. */
export const FROM_LEFT = 10;
export const FROM_ABOVE = 26;
export const ALL_MODES: readonly number[] = Array.from(
  { length: 35 },
  (_, mode) => mode,
);

/** How far, in 1/32 pixel, a direction moves sideways per row (per column, up to mode 17). */
const HALF_FAN = [
  32, 26, 21, 17, 13, 9, 5, 2, 0, -2, -5, -9, -13, -17, -21, -26,
];
const DISPLACEMENTS = [...HALF_FAN, -32, ...HALF_FAN.slice(1).reverse(), 32];

export const displacement = (mode: number): number =>
  DISPLACEMENTS[mode - 2] ?? 0;

export const isVertical = (mode: number): boolean => mode >= 18;

/** The pixels around a block. Index 0 is the corner in both; then outward, two block sides. */
export interface Neighbors {
  readonly above: Float64Array;
  readonly left: Float64Array;
}

/** Reads a block's neighbors, repeating the nearest one where a pixel isn't decoded yet. */
export function neighbors(
  decoded: Plane,
  isDecoded: (x: number, y: number) => boolean,
  x: number,
  y: number,
  size: number,
): Neighbors {
  // One line from the bottom of the left column, over the corner, to the end of the row above.
  const line = new Float64Array(4 * size + 1).fill(Number.NaN);
  for (let i = 0; i < line.length; i++) {
    const px = i < 2 * size ? x - 1 : x - 1 + (i - 2 * size);
    const py = i < 2 * size ? y - 1 + (2 * size - i) : y - 1;
    if (isDecoded(px, py)) line[i] = decoded.data[py * decoded.width + px] ?? 0;
  }
  const first = line.findIndex((value) => !Number.isNaN(value));
  // With no neighbors at all, prediction starts from mid-gray.
  let previous = first < 0 ? 128 : (line[first] ?? 0);
  for (let i = 0; i < line.length; i++) {
    const value = line[i] ?? 0;
    if (Number.isNaN(value)) line[i] = previous;
    else previous = value;
  }
  return {
    above: line.slice(2 * size),
    left: line.slice(0, 2 * size + 1).reverse(),
  };
}

function predictPlanar(
  { above, left }: Neighbors,
  size: number,
  result: Float64Array,
): void {
  const right = above[size + 1] ?? 0;
  const bottom = left[size + 1] ?? 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const across = (size - 1 - x) * (left[y + 1] ?? 0) + (x + 1) * right;
      const down = (size - 1 - y) * (above[x + 1] ?? 0) + (y + 1) * bottom;
      result[y * size + x] = Math.floor((across + down + size) / (2 * size));
    }
  }
}

function predictFlat(
  { above, left }: Neighbors,
  size: number,
  result: Float64Array,
): void {
  let sum = size;
  for (let i = 1; i <= size; i++) sum += (above[i] ?? 0) + (left[i] ?? 0);
  result.fill(Math.floor(sum / (2 * size)), 0, size * size);
}

/** Room for the longest edge a direction needs: three sides of the largest block. */
const reference = new Float64Array(3 * 32 + 2);

function predictDirection(
  { above, left }: Neighbors,
  size: number,
  mode: number,
  result: Float64Array,
): void {
  const vertical = isVertical(mode);
  const step = displacement(mode);
  const main = vertical ? above : left;
  const side = vertical ? left : above;
  // The main edge, extended past the corner with pixels of the side edge when it's needed.
  for (let i = 0; i <= 2 * size; i++) reference[size + i] = main[i] ?? 0;
  if (step < 0) {
    for (let i = 1; i <= (-step * size) >> 5; i++) {
      reference[size - i] = side[Math.round((i * 32) / -step)] ?? 0;
    }
  }
  for (let along = 0; along < size; along++) {
    const offset = (along + 1) * step;
    const whole = offset >> 5;
    const part = offset & 31;
    for (let across = 0; across < size; across++) {
      const from = size + across + whole + 1;
      const value =
        ((32 - part) * (reference[from] ?? 0) +
          part * (reference[from + 1] ?? 0) +
          16) >>
        5;
      result[vertical ? along * size + across : across * size + along] = value;
    }
  }
}

/** Fills the start of `result`, or a new array, with the predicted block. */
export function predict(
  edge: Neighbors,
  size: number,
  mode: number,
  result = new Float64Array(size * size),
): Float64Array {
  if (mode === PLANAR) predictPlanar(edge, size, result);
  else if (mode === DC) predictFlat(edge, size, result);
  else predictDirection(edge, size, mode, result);
  return result;
}
