// A small encoder for one picture's luma: intra prediction, DCT, quantizer and adaptive bit
// costs, with every decision made by rate and distortion.

import { createPlane, type Plane } from "../../../lib/plane";
import { Model } from "./entropy";
import { DC, neighbors, predict, type Neighbors } from "./intra";
import {
  dequantize,
  forwardDct,
  inverseDct,
  quantize,
  quantizerStep,
} from "./transform";

export interface Settings {
  readonly qp: number;
  /** Block sizes to choose from, largest first, each half the one before. */
  readonly sizes: readonly number[];
  readonly modes: readonly number[];
}

/** Every block size there is, largest first. */
export const ALL_SIZES: readonly number[] = [32, 16, 8, 4];

export interface Block {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly mode: number;
  readonly levels: Int32Array;
}

/** A way to code an area, with its price. */
export interface Choice {
  readonly blocks: readonly Block[];
  readonly bits: number;
  /** Summed squared error. */
  readonly distortion: number;
  /** Distortion plus lambda times bits: the number the encoder minimizes. */
  readonly cost: number;
}

/** What one bit is worth in squared error: H.264's and HEVC's usual formula. */
export const lagrangian = (qp: number): number => 0.85 * 2 ** ((qp - 12) / 3);

const CELL = 4;
const scratch = new Float64Array(32 * 32);
/** Modes that get a full trial, after a quick look at all of them. */
const FULL_TRIALS = 3;

export class Encoder {
  readonly decoded: Plane;
  readonly areaSize: number;
  bits = 0;
  readonly blocks: Block[] = [];
  private readonly model = new Model();
  private readonly step: number;
  private readonly lambda: number;
  private readonly columns: number;
  private readonly rows: number;
  /** Per 4x4 cell: the mode it was coded with plus one, or 0 while it isn't decoded. */
  private readonly modes: Uint8Array;

  constructor(
    private readonly source: Plane,
    private readonly settings: Settings,
  ) {
    this.decoded = createPlane(source.width, source.height);
    this.areaSize = settings.sizes[0] ?? CELL;
    this.step = quantizerStep(settings.qp);
    this.lambda = lagrangian(settings.qp);
    this.columns = Math.ceil(source.width / CELL);
    this.rows = Math.ceil(source.height / CELL);
    this.modes = new Uint8Array(this.columns * this.rows);
  }

  /** Codes the picture area by area; yields after each one, so a page can stay responsive. */
  *run(): Generator<undefined, void> {
    for (let y = 0; y < this.source.height; y += this.areaSize) {
      for (let x = 0; x < this.source.width; x += this.areaSize) {
        this.write(this.decide(x, y, this.areaSize, this.settings.sizes));
        yield;
      }
    }
  }

  /** Codes everything before one area, then prices that area with each set of block sizes. */
  *compare(
    x: number,
    y: number,
    alternatives: readonly (readonly number[])[],
    report: (choices: readonly Choice[]) => void,
  ): Generator<undefined, void> {
    const columns = Math.ceil(this.source.width / this.areaSize);
    const areas = this.run();
    for (let i = (y * columns + x) / this.areaSize; i > 0; i--) {
      areas.next();
      yield;
    }
    report(
      alternatives.map((sizes) => {
        const choice = this.decide(x, y, this.areaSize, sizes);
        this.mark(x, y, this.areaSize, 0);
        return choice;
      }),
    );
  }

  /** The cheapest way to code a square with blocks of these sizes; leaves it decoded. */
  private decide(
    x: number,
    y: number,
    size: number,
    sizes: readonly number[],
  ): Choice {
    const whole = sizes.includes(size) ? this.code(x, y, size) : undefined;
    if (!sizes.some((other) => other < size)) {
      if (!whole) throw new Error("No block size to try");
      return whole;
    }
    const pixels = this.copy(x, y, size);
    this.mark(x, y, size, 0);
    const split = this.split(x, y, size, sizes);
    if (!whole || split.cost < whole.cost) return split;
    this.paste(x, y, size, pixels);
    this.mark(x, y, size, (whole.blocks[0]?.mode ?? DC) + 1);
    return whole;
  }

  private split(
    x: number,
    y: number,
    size: number,
    sizes: readonly number[],
  ): Choice {
    const half = size / 2;
    const parts = [
      this.decide(x, y, half, sizes),
      this.decide(x + half, y, half, sizes),
      this.decide(x, y + half, half, sizes),
      this.decide(x + half, y + half, half, sizes),
    ];
    const sum = (value: (part: Choice) => number): number =>
      parts.reduce((total, part) => total + value(part), 0);
    return this.price(
      parts.flatMap((part) => part.blocks),
      sum((part) => part.bits) + this.splitBits(size, true),
      sum((part) => part.distortion),
    );
  }

  /** Whether a block is split is only written down where the settings leave a choice. */
  private splitBits(size: number, isSplit: boolean): number {
    const canSplit = this.settings.sizes.some((other) => other < size);
    return canSplit ? this.model.split(size, isSplit) : 0;
  }

  private price(
    blocks: readonly Block[],
    bits: number,
    distortion: number,
  ): Choice {
    return { blocks, bits, distortion, cost: distortion + this.lambda * bits };
  }

  /** The best mode for one block, tried in full; leaves the block decoded. */
  private code(x: number, y: number, size: number): Choice {
    const edge = neighbors(
      this.decoded,
      (px, py) => this.isDecoded(px, py),
      x,
      y,
      size,
    );
    const { modes } = this.settings;
    const candidates = modes
      .map((mode) => ({
        mode,
        rough:
          this.roughError(x, y, size, predict(edge, size, mode, scratch)) +
          Math.sqrt(this.lambda) * this.modeBits(x, y, mode),
      }))
      .sort((a, b) => a.rough - b.rough)
      .slice(0, FULL_TRIALS);
    let best: Choice | undefined;
    let bestPixels: Float64Array = new Float64Array(0);
    for (const { mode } of candidates) {
      const trial = this.trial(x, y, size, mode, edge);
      const bits = trial.bits + this.splitBits(size, false);
      const choice = this.price([trial.block], bits, trial.distortion);
      if (!best || choice.cost < best.cost) {
        best = choice;
        bestPixels = trial.pixels;
      }
    }
    if (!best) throw new Error("No prediction mode to try");
    this.paste(x, y, size, bestPixels);
    this.mark(x, y, size, (best.blocks[0]?.mode ?? DC) + 1);
    return best;
  }

  /** Codes one block in one mode, without keeping it. */
  private trial(
    x: number,
    y: number,
    size: number,
    mode: number,
    edge: Neighbors,
  ): {
    block: Block;
    bits: number;
    distortion: number;
    pixels: Float64Array;
  } {
    const prediction = predict(edge, size, mode);
    const residual = this.residual(x, y, size, prediction);
    const levels = quantize(forwardDct(residual, size), this.step);
    const pixels = rebuild(prediction, levels, size, this.step);
    let distortion = 0;
    this.each(x, y, size, (index, sample) => {
      const error = (this.source.data[sample] ?? 0) - (pixels[index] ?? 0);
      distortion += error * error;
    });
    const block = { x, y, size, mode, levels };
    return { block, bits: this.bitsFor(block), distortion, pixels };
  }

  /** Whether the pixel can be predicted from yet. The encoder never reads the others. */
  isDecoded(x: number, y: number): boolean {
    return this.cellAt(x, y) > 0;
  }

  /** What a block costs with the probabilities learned so far. */
  bitsFor({ x, y, size, mode, levels }: Block): number {
    return this.modeBits(x, y, mode) + this.model.levels(levels, size);
  }

  residual(
    x: number,
    y: number,
    size: number,
    prediction: Float64Array,
  ): Float64Array {
    const result = new Float64Array(size * size);
    this.each(x, y, size, (index, sample) => {
      result[index] =
        (this.source.data[sample] ?? 0) - (prediction[index] ?? 0);
    });
    return result;
  }

  /** Sum of absolute differences: a cheap guess at what a prediction will cost. */
  private roughError(
    x: number,
    y: number,
    size: number,
    prediction: Float64Array,
  ): number {
    const { data, width } = this.source;
    let sum = 0;
    for (let row = 0; row < size; row++) {
      const start = (y + row) * width + x;
      for (let column = 0; column < size; column++) {
        sum += Math.abs(
          (data[start + column] ?? 0) - (prediction[row * size + column] ?? 0),
        );
      }
    }
    return sum;
  }

  private modeBits(x: number, y: number, mode: number): number {
    if (this.settings.modes.length === 1) return 0;
    return this.model.mode(
      mode,
      this.modeNear(x - 1, y),
      this.modeNear(x, y - 1),
    );
  }

  private modeNear(x: number, y: number): number {
    const cell = this.cellAt(x, y);
    return cell > 0 ? cell - 1 : DC;
  }

  /** Codes the chosen blocks for real: the model learns, and the bits count. */
  private write(choice: Choice): void {
    this.model.learning = true;
    const { x, y } = choice.blocks[0] ?? { x: 0, y: 0 };
    this.writeSplits(choice.blocks, x, y, this.areaSize);
    for (const block of choice.blocks) {
      this.bits += this.bitsFor(block);
      this.blocks.push(block);
    }
    this.model.learning = false;
  }

  private writeSplits(
    blocks: readonly Block[],
    x: number,
    y: number,
    size: number,
  ): void {
    if (!this.settings.sizes.some((other) => other < size)) return;
    const inside = blocks.filter(
      (block) =>
        block.x >= x &&
        block.x < x + size &&
        block.y >= y &&
        block.y < y + size,
    );
    const isSplit = inside.some((block) => block.size < size);
    this.bits += this.splitBits(size, isSplit);
    if (!isSplit) return;
    const half = size / 2;
    for (const dy of [0, half]) {
      for (const dx of [0, half])
        this.writeSplits(inside, x + dx, y + dy, half);
    }
  }

  private cellAt(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.source.width || y >= this.source.height) {
      return 0;
    }
    return this.modes[(y >> 2) * this.columns + (x >> 2)] ?? 0;
  }

  private mark(x: number, y: number, size: number, value: number): void {
    for (let row = y / CELL; row < (y + size) / CELL; row++) {
      const start = row * this.columns + x / CELL;
      this.modes.fill(value, start, start + size / CELL);
    }
  }

  private copy(x: number, y: number, size: number): Float64Array {
    const pixels = new Float64Array(size * size);
    this.each(x, y, size, (index, sample) => {
      pixels[index] = this.decoded.data[sample] ?? 0;
    });
    return pixels;
  }

  private paste(
    x: number,
    y: number,
    size: number,
    pixels: Float64Array,
  ): void {
    this.each(x, y, size, (index, sample) => {
      this.decoded.data[sample] = pixels[index] ?? 0;
    });
  }

  /** Visits a block's pixels: the index in the block, and in the picture. */
  private each(
    x: number,
    y: number,
    size: number,
    visit: (index: number, sample: number) => void,
  ): void {
    const { width } = this.source;
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        visit(row * size + column, (y + row) * width + x + column);
      }
    }
  }
}

/** What the decoder does with a block: prediction plus the residual it can still recover. */
export function rebuild(
  prediction: Float64Array,
  levels: Int32Array,
  size: number,
  step: number,
): Float64Array {
  const residual = inverseDct(dequantize(levels, step), size);
  return prediction.map((value, index) =>
    Math.min(255, Math.max(0, Math.round(value + (residual[index] ?? 0)))),
  );
}
