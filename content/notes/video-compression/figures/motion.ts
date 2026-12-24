// Motion compensation: fetching a block from the previous frame, and finding where it came from.

import type { Plane } from "../../../lib/plane";

/** From a block to its match in the previous frame, in quarter pixels, as in H.264 and HEVC. */
export interface Vector {
  readonly x: number;
  readonly y: number;
}

/** The search looks this many pixels each way. */
export const RANGE = 16;

/** HEVC's luma filters: how eight pixels in a row make a sample at 0, 1/4, 1/2 or 3/4 of one. */
const TAPS = [
  [0, 0, 0, 64, 0, 0, 0, 0],
  [-1, 4, -10, 58, 17, -5, 1, 0],
  [-1, 4, -11, 40, 40, -11, 4, -1],
  [0, 1, -5, 17, 58, -10, 4, -1],
];

const MARGIN = 32;

/** A frame with its border pixels repeated outward, so that a vector may point past the edge. */
export class Reference {
  private readonly stride: number;
  private readonly data: Uint8ClampedArray;

  constructor(frame: Plane) {
    const { width, height } = frame;
    this.stride = width + 2 * MARGIN;
    this.data = new Uint8ClampedArray(this.stride * (height + 2 * MARGIN));
    for (let i = 0; i < this.data.length; i++) {
      const x = (i % this.stride) - MARGIN;
      const y = Math.floor(i / this.stride) - MARGIN;
      const inside =
        Math.min(height - 1, Math.max(0, y)) * width +
        Math.min(width - 1, Math.max(0, x));
      this.data[i] = frame.data[inside] ?? 0;
    }
  }

  /** The block a vector points at, interpolated when it falls between pixels. */
  fetch(x: number, y: number, size: number, vector: Vector): Float64Array {
    const start = this.index(x + (vector.x >> 2), y + (vector.y >> 2));
    const across = TAPS[vector.x & 3] ?? [];
    const down = TAPS[vector.y & 3] ?? [];
    const rows = size + 7;
    const wide = new Float64Array(size * rows);
    for (let row = 0; row < rows; row++) {
      const from = start + (row - 3) * this.stride;
      for (let column = 0; column < size; column++) {
        let sum = 0;
        for (let tap = 0; tap < 8; tap++) {
          sum += (across[tap] ?? 0) * (this.data[from + column + tap - 3] ?? 0);
        }
        wide[row * size + column] = sum;
      }
    }
    const result = new Float64Array(size * size);
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        let sum = 0;
        for (let tap = 0; tap < 8; tap++) {
          sum += (down[tap] ?? 0) * (wide[(row + tap) * size + column] ?? 0);
        }
        result[row * size + column] = Math.min(
          255,
          Math.max(0, Math.round(sum / (64 * 64))),
        );
      }
    }
    return result;
  }

  /** Summed absolute difference between a block and the one a whole-pixel vector points at. */
  error(
    frame: Plane,
    x: number,
    y: number,
    size: number,
    dx: number,
    dy: number,
  ): number {
    const start = this.index(x + dx, y + dy);
    let sum = 0;
    for (let row = 0; row < size; row++) {
      const own = (y + row) * frame.width + x;
      const other = start + row * this.stride;
      for (let column = 0; column < size; column++) {
        sum += Math.abs(
          (frame.data[own + column] ?? 0) - (this.data[other + column] ?? 0),
        );
      }
    }
    return sum;
  }

  private index(x: number, y: number): number {
    return (y + MARGIN) * this.stride + x + MARGIN;
  }
}

export function differenceFrom(
  frame: Plane,
  x: number,
  y: number,
  size: number,
  prediction: Float64Array,
): number {
  let sum = 0;
  for (let i = 0; i < prediction.length; i++) {
    const own = (y + Math.floor(i / size)) * frame.width + x + (i % size);
    sum += Math.abs((frame.data[own] ?? 0) - (prediction[i] ?? 0));
  }
  return sum;
}

/** The length of an Exp-Golomb code, which writes small numbers in few bits. */
const codeLength = (value: number): number =>
  2 * Math.floor(Math.log2(2 * Math.abs(value) + 1)) + 1;

/** What a bit is worth in summed absolute difference, at a middling quality. */
const BIT_PRICE = 6;

/** A vector is written as its difference from a neighbor's, so an odd one out costs more. */
const vectorPrice = (vector: Vector, near: Vector): number =>
  BIT_PRICE * (codeLength(vector.x - near.x) + codeLength(vector.y - near.y));

export interface Match {
  readonly whole: Vector;
  readonly quarter: Vector;
}

/** Tries every whole-pixel vector in range, then half and quarter pixels around the best. */
export function search(
  frame: Plane,
  reference: Reference,
  x: number,
  y: number,
  size: number,
  near: Vector,
): Match {
  let whole: Vector = { x: 0, y: 0 };
  let lowest = Number.POSITIVE_INFINITY;
  for (let dy = -RANGE; dy <= RANGE; dy++) {
    for (let dx = -RANGE; dx <= RANGE; dx++) {
      const vector = { x: 4 * dx, y: 4 * dy };
      const price =
        reference.error(frame, x, y, size, dx, dy) + vectorPrice(vector, near);
      if (price < lowest) {
        lowest = price;
        whole = vector;
      }
    }
  }
  let quarter = whole;
  for (const step of [2, 1]) {
    const center = quarter;
    for (let i = 0; i < 9; i++) {
      const vector = {
        x: center.x + ((i % 3) - 1) * step,
        y: center.y + (Math.floor(i / 3) - 1) * step,
      };
      const price =
        differenceFrom(frame, x, y, size, reference.fetch(x, y, size, vector)) +
        vectorPrice(vector, near);
      if (price < lowest) {
        lowest = price;
        quarter = vector;
      }
    }
  }
  return { whole, quarter };
}
