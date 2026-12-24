// "Follow one block": prediction, residual, coefficients, levels and the rebuilt block.

import {
  Background,
  byId,
  choice,
  clamp,
  onArrowKey,
  position,
  svg,
  text,
} from "../../../lib/dom";
import { paintGray } from "../../../lib/picture";
import type { Plane } from "../../../lib/plane";
import { paintDecoded } from "./decoded";
import { Encoder, rebuild } from "./encoder";
import {
  ALL_MODES,
  DC,
  FROM_ABOVE,
  neighbors,
  PLANAR,
  predict,
  type Neighbors,
} from "./intra";
import { forwardDct, quantize, quantizerStep } from "./transform";

const SIZE = 8;

/** Which way the pixels are copied, for modes 2 to 34. */
const arrow = (mode: number): string =>
  mode < 6 ? "↗" : mode < 14 ? "→" : mode < 22 ? "↘" : mode < 30 ? "↓" : "↙";

/** An 8×8 table of numbers, tinted by size. Each cell is 20 units wide. */
function drawNumbers(root: SVGSVGElement, values: ArrayLike<number>): void {
  const largest = Math.max(1, ...Array.from(values, Math.abs));
  root.replaceChildren(
    ...Array.from(values, (value, index) => {
      const x = 20 * (index % SIZE);
      const y = 20 * Math.floor(index / SIZE);
      const shade = Math.sqrt(Math.abs(value) / largest) * 0.75;
      return svg(
        "g",
        {},
        svg("rect", {
          x: x + 0.5,
          y: y + 0.5,
          width: 19,
          height: 19,
          rx: 2,
          class: "cell-tint",
          "fill-opacity": shade.toFixed(3),
        }),
        svg(
          "text",
          { x: x + 10, y: y + 12.8, class: value === 0 ? "cell zero" : "cell" },
          String(value).replace("-", "−"),
        ),
      );
    }),
  );
}

/** The predicted block with the decoded pixels above it and to its left, one pixel apart. */
function drawPrediction(
  canvas: HTMLCanvasElement,
  edge: Neighbors,
  prediction: Float64Array,
): void {
  const side = SIZE + 2;
  paintGray(canvas, side, side, (index) => {
    const x = (index % side) - 2;
    const y = Math.floor(index / side) - 2;
    if (x >= 0 && y >= 0) return prediction[y * SIZE + x] ?? 0;
    if (y === -2 && x !== -1) return edge.above[x < 0 ? 0 : x + 1] ?? 0;
    return x === -2 ? (edge.left[y < 0 ? 0 : y + 1] ?? 0) : 0;
  });
  const context = canvas.getContext("2d");
  context?.clearRect(1, 1, side, 1);
  context?.clearRect(1, 1, 1, side);
  context?.clearRect(0, 1, 1, 1);
  context?.clearRect(1, 0, 1, 1);
}

type ModeChoice = "best" | "flat" | "planar" | "direction";

export function setUpBlockFigure(picture: ImageData, luma: Plane): void {
  const canvas = byId("block-picture", HTMLCanvasElement);
  const overlay = byId("block-overlay", SVGSVGElement);
  const quantizer = byId("block-qp", HTMLInputElement);
  const quantizerValue = byId("block-qp-value", HTMLOutputElement);
  const direction = byId("block-direction", HTMLInputElement);
  const directionValue = byId("block-direction-value", HTMLOutputElement);
  const original = byId("block-original", HTMLCanvasElement);
  const predicted = byId("block-predicted", HTMLCanvasElement);
  const residualView = byId("block-residual", HTMLCanvasElement);
  const coefficientView = byId("block-coefficients", SVGSVGElement);
  const levelView = byId("block-levels", SVGSVGElement);
  const rebuiltView = byId("block-rebuilt", HTMLCanvasElement);
  const summary = byId("block-summary", HTMLElement);
  const marker = svg("rect", {
    width: SIZE,
    height: SIZE,
    class: "picture-marker",
  });
  overlay.append(marker);

  let column = 12;
  let row = 6;
  let mode: ModeChoice = "best";
  let encoder: Encoder | undefined;

  const pressMode = choice(
    {
      best: byId("block-mode-best", HTMLButtonElement),
      flat: byId("block-mode-flat", HTMLButtonElement),
      planar: byId("block-mode-planar", HTMLButtonElement),
      direction: byId("block-mode-direction", HTMLButtonElement),
    },
    (value) => {
      mode = value;
      render();
    },
  );

  function render(): void {
    if (!encoder) return;
    const { decoded } = encoder;
    const x = column * SIZE;
    const y = row * SIZE;
    marker.setAttribute("x", String(x));
    marker.setAttribute("y", String(y));
    // At its turn, a block can see everything above it and what is left of it in its own row.
    const edge = neighbors(
      decoded,
      (px, py) =>
        px >= 0 &&
        py >= 0 &&
        px < decoded.width &&
        (py < y || (px < x && py < y + SIZE)),
      x,
      y,
      SIZE,
    );
    const best =
      encoder.blocks.find((block) => block.x === x && block.y === y)?.mode ??
      DC;
    const chosen = {
      best,
      flat: DC,
      planar: PLANAR,
      direction: Number(direction.value),
    }[mode];
    if (mode !== "direction") {
      direction.value = String(chosen > DC ? chosen : FROM_ABOVE);
    }
    directionValue.value =
      chosen === DC
        ? "flat"
        : chosen === PLANAR
          ? "planar"
          : text`${chosen} ${arrow(chosen)}`;

    const step = quantizerStep(Number(quantizer.value));
    const prediction = predict(edge, SIZE, chosen);
    const residual = encoder.residual(x, y, SIZE, prediction);
    const coefficients = forwardDct(residual, SIZE);
    const levels = quantize(coefficients, step);
    const rebuilt = rebuild(prediction, levels, SIZE, step);
    const source = (index: number): number =>
      luma.data[
        (y + Math.floor(index / SIZE)) * luma.width + x + (index % SIZE)
      ] ?? 0;
    paintGray(original, SIZE, SIZE, source);
    drawPrediction(predicted, edge, prediction);
    paintGray(
      residualView,
      SIZE,
      SIZE,
      (index) => 128 + 2 * (residual[index] ?? 0),
    );
    drawNumbers(coefficientView, coefficients.map(Math.round));
    drawNumbers(levelView, levels);
    paintGray(rebuiltView, SIZE, SIZE, (index) => rebuilt[index] ?? 0);

    const sent = levels.filter((level) => level !== 0).length;
    const bits = encoder.bitsFor({ x, y, size: SIZE, mode: chosen, levels });
    const average = (values: Float64Array): string =>
      (
        values.reduce((sum, value) => sum + Math.abs(value), 0) / values.length
      ).toFixed(1);
    const loss = rebuilt.map((value, index) => value - source(index));
    summary.textContent = text`The prediction is off by ${average(residual)} per pixel, on a brightness scale from 0 to 255. ${sent} of 64 levels aren't zero, so the block takes about ${bits.toFixed(0)} bits. Uncompressed, its 64 pixels take 512. Rebuilt, it is off by ${average(loss)}.`;
  }

  const background = new Background();

  function* encode(): Generator<undefined, void> {
    const next = new Encoder(luma, {
      qp: Number(quantizer.value),
      sizes: [SIZE],
      modes: ALL_MODES,
    });
    yield* next.run();
    encoder = next;
    paintDecoded(canvas, picture, luma, next.decoded);
    render();
  }

  function start(): void {
    quantizerValue.value = quantizer.value;
    background.start(encode());
  }

  function select(newColumn: number, newRow: number): void {
    column = clamp(newColumn, 0, luma.width / SIZE - 1);
    row = clamp(newRow, 0, luma.height / SIZE - 1);
    render();
  }

  overlay.addEventListener("click", (event) => {
    const { x, y } = position(event, overlay, luma.width, luma.height);
    select(Math.floor(x / SIZE), Math.floor(y / SIZE));
  });
  onArrowKey(overlay, (dx, dy) => {
    select(column + dx, row + dy);
  });
  quantizer.addEventListener("input", start);
  direction.addEventListener("input", () => {
    mode = "direction";
    pressMode(mode);
    render();
  });
  start();
}
