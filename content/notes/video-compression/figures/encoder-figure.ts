// "Let the encoder choose": the picture coded with more or less freedom, and what each costs.

import {
  Background,
  byId,
  choice,
  clamp,
  html,
  onArrowKey,
  position,
  svg,
  text,
  toggle,
} from "../../../lib/dom";
import { psnr, squaredError, type Plane } from "../../../lib/plane";
import { fit, Plot, type Point } from "../../../lib/plot";
import { paintDecoded } from "./decoded";
import { ALL_SIZES, Encoder, type Block, type Choice } from "./encoder";
import { ALL_MODES, DC } from "./intra";

type Effort = "flat" | "modes" | "sizes";

const EFFORTS: Record<
  Effort,
  { readonly sizes: readonly number[]; readonly modes: readonly number[] }
> = {
  flat: { sizes: [8], modes: [DC] },
  modes: { sizes: [8], modes: ALL_MODES },
  sizes: { sizes: ALL_SIZES, modes: ALL_MODES },
};
const EFFORT_NAMES = Object.keys(EFFORTS) as Effort[];

const AREA = 32;
/** The ways to divide one area that the table prices, from coarse to fine, then the mix. */
const DIVISIONS = [[32], [16], [8], [4], ALL_SIZES];
/** Quantizers coded in the background, so that the chart has its curves. */
const CURVE = [20, 26, 32, 38, 44];

interface Result {
  readonly qp: number;
  readonly bits: number;
  readonly quality: number;
  readonly milliseconds: number;
  readonly decoded: Plane;
  readonly blocks: readonly Block[];
}

export function setUpEncoderFigure(picture: ImageData, luma: Plane): void {
  const canvas = byId("encoder-picture", HTMLCanvasElement);
  const overlay = byId("encoder-overlay", SVGSVGElement);
  const quantizer = byId("encoder-qp", HTMLInputElement);
  const quantizerValue = byId("encoder-qp-value", HTMLOutputElement);
  const bordersButton = byId("encoder-borders", HTMLButtonElement);
  const rows = byId("encoder-rows", HTMLTableSectionElement);
  const areaRows = byId("encoder-area", HTMLTableSectionElement);
  const saving = byId("encoder-saving", HTMLElement);
  const plotRoot = byId("encoder-plot", SVGSVGElement);
  const borders = svg("path", { class: "picture-grid" });
  const marker = svg("rect", {
    width: AREA,
    height: AREA,
    class: "picture-marker",
  });
  overlay.append(borders, marker);

  const samples = luma.width * luma.height;
  const results = new Map<string, Result>();
  const foreground = new Background();
  const comparison = new Background();
  let effort: Effort = "sizes";
  let area = { x: 160, y: 96 };
  /** What is on the screen. */
  let shown: { decoded: Plane; blocks: readonly Block[] } = {
    decoded: luma,
    blocks: [],
  };
  let plotWidth = 0;

  const key = (kind: Effort, qp: number): string => text`${kind} ${qp}`;
  const currentQp = (): number => Number(quantizer.value);

  /** Codes the picture unless it's been coded this way before. */
  function* code(
    kind: Effort,
    qp: number,
    onProgress: (encoder: Encoder) => void = () => undefined,
  ): Generator<undefined, void> {
    if (results.has(key(kind, qp))) return;
    const encoder = new Encoder(luma, { qp, ...EFFORTS[kind] });
    encoder.decoded.data.set(shown.decoded.data);
    let milliseconds = 0;
    let reported = performance.now();
    const steps = encoder.run();
    for (;;) {
      const start = performance.now();
      const { done } = steps.next();
      const now = performance.now();
      milliseconds += now - start;
      if (done) break;
      if (now - reported > 60) {
        onProgress(encoder);
        reported = now;
      }
      yield;
    }
    results.set(key(kind, qp), {
      qp,
      bits: encoder.bits,
      quality: psnr(squaredError(luma, encoder.decoded), samples),
      milliseconds,
      decoded: encoder.decoded,
      blocks: encoder.blocks,
    });
  }

  /** The chosen encoder first, then the other two, then the curves of the chart. */
  function* codeAll(): Generator<undefined, void> {
    const qp = currentQp();
    const before = shown.blocks;
    yield* code(effort, qp, (encoder) => {
      // Until its turn comes, an area keeps the pixels and blocks it had.
      const waiting = before.filter(({ x, y }) => !encoder.isDecoded(x, y));
      drawPicture(encoder.decoded, [...encoder.blocks, ...waiting]);
    });
    render();
    for (const step of [qp, ...CURVE]) {
      for (const kind of EFFORT_NAMES) {
        yield* code(kind, step);
        renderNumbers();
      }
    }
  }

  function drawPicture(decoded: Plane, blocks: readonly Block[]): void {
    shown = { decoded, blocks };
    paintDecoded(canvas, picture, luma, decoded);
    borders.setAttribute(
      "d",
      blocks
        .map(({ x, y, size }) => text`M${x} ${y + size}v${-size}h${size}`)
        .join(""),
    );
  }

  function render(): void {
    const result = results.get(key(effort, currentQp()));
    if (result) drawPicture(result.decoded, result.blocks);
    renderNumbers();
  }

  const curve = (kind: Effort): Point[] =>
    Array.from(results)
      .filter(([name]) => name.startsWith(kind))
      .map(([, { bits, quality }]): Point => [bits / 1000, quality])
      .sort(([a], [b]) => a - b);

  function renderNumbers(): void {
    const qp = currentQp();
    rows.replaceChildren(
      ...EFFORT_NAMES.map((kind) => {
        const result = results.get(key(kind, qp));
        const cell = (value: string): HTMLTableCellElement =>
          html("td", { class: "num" }, value);
        const names = {
          flat: "8×8 blocks, flat only",
          modes: "8×8 blocks, 35 modes",
          sizes: "32×32 to 4×4, 35 modes",
        };
        return html(
          "tr",
          kind === effort ? { class: "is-chosen" } : {},
          html("td", {}, names[kind]),
          cell(result ? (result.bits / 1000).toFixed(1) : "…"),
          cell(result ? result.quality.toFixed(1) : "…"),
          cell(result ? result.milliseconds.toFixed(0) : "…"),
        );
      }),
    );
    // Reading between two points is only fair once the whole curve is there.
    const isComplete = CURVE.every((step) => results.has(key("flat", step)));
    const best = isComplete ? results.get(key("sizes", qp)) : undefined;
    const flat = best && bitsAt(curve("flat"), best.quality);
    saving.textContent =
      best && flat
        ? text`At the quality the full search reaches here, flat prediction alone would take ${((100 * 1000 * flat) / best.bits - 100).toFixed(0)}% more bits.`
        : "";
    drawPlot();
  }

  function drawPlot(): void {
    if (plotWidth === 0) return;
    const plot = new Plot(
      plotRoot,
      { left: 44, right: plotWidth - 14, top: 30, bottom: 250 },
      {
        low: 5,
        high: 200,
        logarithmic: true,
        ticks: [5, 10, 20, 50, 100, 200],
        title: "Kilobits for the picture",
      },
      { low: 24, high: 44, ticks: [24, 28, 32, 36, 40, 44], title: "PSNR, dB" },
    );
    for (const [index, kind] of EFFORT_NAMES.entries()) {
      const series = text`series-${index + 1}`;
      plot.line(curve(kind), series);
      const result = results.get(key(kind, currentQp()));
      if (result) plot.dot([result.bits / 1000, result.quality], series);
    }
  }

  function* compareArea(): Generator<undefined, void> {
    const { x, y } = area;
    const encoder = new Encoder(luma, { qp: currentQp(), ...EFFORTS.sizes });
    yield* encoder.compare(x, y, DIVISIONS, renderArea);
  }

  function renderArea(choices: readonly Choice[]): void {
    const names = [
      "One 32×32 block",
      "Four 16×16",
      "Sixteen 8×8",
      "Sixty-four 4×4",
      "The best mix",
    ];
    const lowest = Math.min(...choices.map(({ cost }) => cost));
    areaRows.replaceChildren(
      ...choices.map((option, index) => {
        const cell = (value: number): HTMLTableCellElement =>
          html("td", { class: "num" }, Math.round(value).toLocaleString("en"));
        return html(
          "tr",
          option.cost === lowest ? { class: "is-chosen" } : {},
          html(
            "td",
            {},
            (names[index] ?? "") +
              (index === choices.length - 1
                ? text` (${option.blocks.length} blocks)`
                : ""),
          ),
          cell(option.distortion),
          cell(option.bits),
          cell(option.cost),
        );
      }),
    );
  }

  function start(): void {
    quantizerValue.value = quantizer.value;
    foreground.start(codeAll());
    comparison.start(compareArea());
  }

  function select(x: number, y: number): void {
    area = {
      x: AREA * clamp(x, 0, luma.width / AREA - 1),
      y: AREA * clamp(y, 0, luma.height / AREA - 1),
    };
    marker.setAttribute("x", String(area.x));
    marker.setAttribute("y", String(area.y));
    comparison.start(compareArea());
  }

  choice<Effort>(
    {
      flat: byId("encoder-flat", HTMLButtonElement),
      modes: byId("encoder-modes", HTMLButtonElement),
      sizes: byId("encoder-sizes", HTMLButtonElement),
    },
    (value) => {
      effort = value;
      foreground.start(codeAll());
    },
  );
  toggle(bordersButton, (isOn) => {
    borders.setAttribute("visibility", isOn ? "visible" : "hidden");
  });
  overlay.addEventListener("click", (event) => {
    const { x, y } = position(event, overlay, luma.width, luma.height);
    select(Math.floor(x / AREA), Math.floor(y / AREA));
  });
  onArrowKey(overlay, (dx, dy) => {
    select(area.x / AREA + dx, area.y / AREA + dy);
  });
  quantizer.addEventListener("input", start);
  fit(plotRoot, 296, (width) => {
    plotWidth = width;
    drawPlot();
  });
  // The table has its rows from the start, so the page doesn't jump when the numbers arrive.
  renderNumbers();
  select(area.x / AREA, area.y / AREA);
  start();
}

/** Bits a curve needs for a given quality, read between its two nearest points. */
function bitsAt(points: readonly Point[], quality: number): number | undefined {
  for (const [index, [bits, value]] of points.entries()) {
    const next = points[index + 1];
    if (!next || value > quality || next[1] < quality) continue;
    const part = (quality - value) / (next[1] - value);
    return bits * (next[0] / bits) ** part;
  }
  return undefined;
}
