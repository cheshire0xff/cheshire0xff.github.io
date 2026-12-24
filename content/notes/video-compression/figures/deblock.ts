// A deblocking filter after HEVC's: it softens the edge between two blocks when the step across
// it is small enough to come from the quantizer, and leaves larger steps alone.

import { type Plane } from "../../../lib/plane";
import type { Block } from "./encoder";

/** Below this much texture beside an edge, the edge is filtered. HEVC's table, as a formula. */
const textureLimit = (qp: number): number =>
  qp < 16 ? 0 : qp <= 28 ? qp - 10 : 2 * qp - 38;

/** The most a pixel may change, by QP from 18 up. HEVC's table. */
const CHANGE_LIMITS = [
  1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 8,
  9, 10, 11, 13, 14, 16, 18, 20, 22, 24,
];

/** The decoded picture with its block edges filtered: first the upright ones, then the level. */
export function deblock(
  decoded: Plane,
  blocks: readonly Block[],
  qp: number,
): Plane {
  const { width, height } = decoded;
  const result: Plane = { width, height, data: decoded.data.slice() };
  for (const block of blocks) {
    if (block.x === 0 || block.x % 8 !== 0) continue;
    for (let i = 0; i < block.size; i += 4) {
      filterEdge(result.data, (block.y + i) * width + block.x, 1, width, qp);
    }
  }
  for (const block of blocks) {
    if (block.y === 0 || block.y % 8 !== 0) continue;
    for (let i = 0; i < block.size; i += 4) {
      filterEdge(result.data, block.y * width + block.x + i, width, 1, qp);
    }
  }
  return result;
}

/** Filters four lines across one edge. `across` steps over it and `along` follows it. */
function filterEdge(
  data: Uint8ClampedArray,
  start: number,
  across: number,
  along: number,
  qp: number,
): void {
  const texture = textureLimit(qp);
  // Edges beside intra blocks get HEVC's strongest setting, which counts as two QP steps more.
  const limit = CHANGE_LIMITS[qp + 2 - 18] ?? 0;
  const pixel = (line: number, distance: number): number =>
    data[start + line * along + distance * across] ?? 0;
  const bend = (line: number, near: number, step: number): number =>
    Math.abs(
      pixel(line, near + 2 * step) -
        2 * pixel(line, near + step) +
        pixel(line, near),
    );
  const bends = [0, 3].map((line) => bend(line, -1, -1) + bend(line, 0, 1));
  if ((bends[0] ?? 0) + (bends[1] ?? 0) >= texture) return;
  const isFlat = [0, 3].every(
    (line, index) =>
      2 * (bends[index] ?? 0) < texture >> 2 &&
      Math.abs(pixel(line, -4) - pixel(line, -1)) +
        Math.abs(pixel(line, 0) - pixel(line, 3)) <
        texture >> 3 &&
      Math.abs(pixel(line, -1) - pixel(line, 0)) < (5 * limit + 1) >> 1,
  );
  for (let line = 0; line < 4; line++) {
    const [p3, p2, p1, p0, q0, q1, q2, q3] = [
      pixel(line, -4),
      pixel(line, -3),
      pixel(line, -2),
      pixel(line, -1),
      pixel(line, 0),
      pixel(line, 1),
      pixel(line, 2),
      pixel(line, 3),
    ];
    const set = (distance: number, value: number, most: number): void => {
      const before = pixel(line, distance);
      data[start + line * along + distance * across] = Math.min(
        before + most,
        Math.max(before - most, value),
      );
    };
    if (isFlat) {
      const most = 2 * limit;
      set(-1, (p2 + 2 * p1 + 2 * p0 + 2 * q0 + q1 + 4) >> 3, most);
      set(-2, (p2 + p1 + p0 + q0 + 2) >> 2, most);
      set(-3, (2 * p3 + 3 * p2 + p1 + p0 + q0 + 4) >> 3, most);
      set(0, (p1 + 2 * p0 + 2 * q0 + 2 * q1 + q2 + 4) >> 3, most);
      set(1, (p0 + q0 + q1 + q2 + 2) >> 2, most);
      set(2, (p0 + q0 + q1 + 3 * q2 + 2 * q3 + 4) >> 3, most);
      continue;
    }
    const change = (9 * (q0 - p0) - 3 * (q1 - p1) + 8) >> 4;
    // A step this large is a real edge in the picture.
    if (Math.abs(change) >= 10 * limit) continue;
    set(-1, p0 + change, limit);
    set(0, q0 - change, limit);
  }
}
