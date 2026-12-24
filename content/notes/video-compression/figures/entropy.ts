// What an adaptive arithmetic coder would spend: every yes-or-no decision costs -log2 of the
// probability the model gave it, and the model learns from each decision it codes. The scheme
// follows HEVC's: a coded flag, the place of the last nonzero level, then the levels from there
// back to the first.

/** Block sizes 4 to 32 use separate probabilities: 0 to 3. */
const sizeClass = (size: number): number => Math.log2(size) - 2;

const CODED = 0;
const SPLIT = CODED + 4;
const SAME_MODE = SPLIT + 4;
const LAST = SAME_MODE + 1;
const NONZERO = LAST + 4 * 10;
const ABOVE_ONE = NONZERO + 4 * 12;
const ABOVE_TWO = ABOVE_ONE + 4 * 5;
const CONTEXTS = ABOVE_TWO + 4 * 5;

/** The binary contexts: how likely a 1 is in each situation. */
export class Model {
  private readonly ones = new Float64Array(CONTEXTS).fill(0.5);
  private readonly seen = new Float64Array(CONTEXTS);
  /** What a 0 and a 1 cost in each context, in bits. */
  private readonly prices = new Float64Array(2 * CONTEXTS).fill(1);
  /** While false, costs are only measured: the model doesn't learn from them. */
  learning = false;

  bit(context: number, value: boolean): number {
    const bits = this.prices[2 * context + (value ? 1 : 0)] ?? 0;
    if (this.learning) this.learn(context, value);
    return bits;
  }

  private learn(context: number, value: boolean): void {
    const seen = this.seen[context] ?? 0;
    const one = this.ones[context] ?? 0;
    // Quick to learn at first, then steady; never quite certain.
    const rate = Math.max(1 / (seen + 2), 1 / 32);
    const moved = one + ((value ? 1 : 0) - one) * rate;
    const next = Math.min(0.985, Math.max(0.015, moved));
    this.ones[context] = next;
    this.seen[context] = seen + 1;
    this.prices[2 * context] = -Math.log2(1 - next);
    this.prices[2 * context + 1] = -Math.log2(next);
  }

  split(size: number, value: boolean): number {
    return this.bit(SPLIT + sizeClass(size), value);
  }

  /** One of 35 modes, given the modes of the blocks to the left and above. */
  mode(mode: number, left: number, above: number): number {
    const likely = mode === left || mode === above;
    // A repeated mode takes a bit to say which neighbor; another takes five, as in HEVC.
    const rest = likely ? (left === above ? 0 : 1) : 5;
    return this.bit(SAME_MODE, likely) + rest;
  }

  levels(levels: Int32Array, size: number): number {
    const kind = sizeClass(size);
    const order = scan(size);
    let last = order.length - 1;
    while (last >= 0 && (levels[order[last] ?? 0] ?? 0) === 0) last--;
    let bits = this.bit(CODED + kind, last >= 0);
    if (last < 0) return bits;
    bits += this.position(last, kind);
    for (let i = last; i >= 0; i--) {
      const position = order[i] ?? 0;
      const x = position % size;
      const y = (position - x) / size;
      const level = Math.abs(levels[position] ?? 0);
      const nearby = neighborhood(levels, size, x, y);
      const busy = Math.min(3, (nearby + 1) >> 1);
      if (i < last) {
        const region = x + y < 2 ? 0 : x + y < 5 ? 1 : 2;
        const context = NONZERO + kind * 12 + region * 4 + busy;
        bits += this.bit(context, level > 0);
      }
      if (level === 0) continue;
      const context = kind * 5 + Math.min(4, nearby);
      bits += 1 + this.bit(ABOVE_ONE + context, level > 1);
      if (level === 1) continue;
      bits += this.bit(ABOVE_TWO + context, level > 2);
      if (level > 2)
        bits += golomb(level - 3, nearby > 8 ? 2 : nearby > 4 ? 1 : 0);
    }
    return bits;
  }

  /** A place in the scan: its magnitude with learned bits, the rest with plain ones. */
  private position(value: number, kind: number): number {
    const magnitude = Math.floor(Math.log2(value + 1));
    let bits = magnitude;
    for (let i = 0; i <= magnitude; i++) {
      bits += this.bit(LAST + kind * 10 + i, i < magnitude);
    }
    return bits;
  }
}

/** The levels already coded next to this one: to the right and below. */
function neighborhood(
  levels: Int32Array,
  size: number,
  x: number,
  y: number,
): number {
  const level = (dx: number, dy: number): number =>
    x + dx < size && y + dy < size
      ? Math.min(4, Math.abs(levels[(y + dy) * size + x + dx] ?? 0))
      : 0;
  return level(1, 0) + level(2, 0) + level(0, 1) + level(0, 2) + level(1, 1);
}

/** Exp-Golomb code length: large levels are rare, so their codes grow with the logarithm. */
const golomb = (value: number, order: number): number =>
  2 * Math.floor(Math.log2((value >> order) + 1)) + 1 + order;

const scans = new Map<number, Int32Array>();

/** Positions from the average (top left) to the finest detail, diagonal by diagonal. */
export function scan(size: number): Int32Array {
  const known = scans.get(size);
  if (known) return known;
  const order = Int32Array.from({ length: size * size }, (_, i) => i).sort(
    (a, b) => {
      const diagonal = (i: number): number => (i % size) + Math.floor(i / size);
      return diagonal(a) - diagonal(b) || a - b;
    },
  );
  scans.set(size, order);
  return order;
}
