// "Mix a block": the 64 premade patterns, how strong each one is, and the block they add up to.

import { byId, clamp, onArrowKey, position, svg, text } from "../../../lib/dom";
import { context2d, paintGray } from "../../../lib/picture";
import { inverseDct } from "./transform";

const SIZE = 8;
/** The gray that stands for zero. */
const ZERO = 128;
/** Empty pixels between two patterns of the set. */
const GAP = 2;
const CELL = SIZE + GAP;
const SIDE = SIZE * CELL - GAP;
/** How strong a pattern is right after a click has put it into the block. */
const ADDED = 40;

/** The pattern that one coefficient stands for, scaled so that its strongest pixel is 1. */
function pattern(index: number): Float64Array {
  const coefficients = new Float64Array(SIZE * SIZE);
  coefficients[index] = 1;
  const values = inverseDct(coefficients, SIZE);
  const strongest = Math.max(...values.map(Math.abs));
  return values.map((value) => value / strongest);
}

/** Every pattern in the place its coefficient has in the block. */
function drawSet(
  canvas: HTMLCanvasElement,
  patterns: readonly Float64Array[],
): void {
  paintGray(canvas, SIDE, SIDE, (index) => {
    const x = index % SIDE;
    const y = Math.floor(index / SIDE);
    const values = patterns[Math.floor(y / CELL) * SIZE + Math.floor(x / CELL)];
    return ZERO + 110 * (values?.[(y % CELL) * SIZE + (x % CELL)] ?? 0);
  });
  const context = context2d(canvas);
  for (let edge = SIZE; edge < SIDE; edge += CELL) {
    context.clearRect(edge, 0, GAP, SIDE);
    context.clearRect(0, edge, SIDE, GAP);
  }
}

export function setUpPatternFigure(): void {
  const overlay = byId("pattern-overlay", SVGSVGElement);
  const slider = byId("pattern-strength", HTMLInputElement);
  const sliderValue = byId("pattern-strength-value", HTMLOutputElement);
  const block = byId("pattern-block", HTMLCanvasElement);
  const summary = byId("pattern-summary", HTMLElement);

  const patterns = Array.from({ length: SIZE * SIZE }, (_, i) => pattern(i));
  const strengths = new Int8Array(SIZE * SIZE);
  strengths[0] = 30;
  strengths[1] = 40;
  strengths[SIZE] = 20;
  let chosen = 1;

  const veils = patterns.map((_, index) =>
    svg("rect", {
      x: CELL * (index % SIZE),
      y: CELL * Math.floor(index / SIZE),
      width: SIZE,
      height: SIZE,
      class: "pattern-veil",
    }),
  );
  const marker = svg("rect", {
    width: SIZE + GAP,
    height: SIZE + GAP,
    class: "picture-marker",
  });
  overlay.append(...veils, marker);

  function render(): void {
    const sum = new Float64Array(SIZE * SIZE);
    patterns.forEach((values, index) => {
      const strength = strengths[index] ?? 0;
      veils[index]?.classList.toggle("in-use", strength !== 0);
      values.forEach((value, pixel) => {
        sum[pixel] = (sum[pixel] ?? 0) + strength * value;
      });
    });
    paintGray(block, SIZE, SIZE, (index) => ZERO + (sum[index] ?? 0));
    marker.setAttribute("x", String(CELL * (chosen % SIZE) - GAP / 2));
    marker.setAttribute(
      "y",
      String(CELL * Math.floor(chosen / SIZE) - GAP / 2),
    );
    slider.value = String(strengths[chosen] ?? 0);
    sliderValue.value = slider.value.replace("-", "−");
    const used = strengths.filter((strength) => strength !== 0).length;
    summary.textContent =
      "Each strength is one coefficient. " +
      (used === 0
        ? "All 64 are zero."
        : text`${used} of the 64 ${used === 1 ? "isn't" : "aren't"} zero.`);
  }

  const place = (column: number, row: number): number =>
    clamp(row, 0, SIZE - 1) * SIZE + clamp(column, 0, SIZE - 1);

  overlay.addEventListener("click", (event) => {
    const { x, y } = position(event, overlay, SIDE, SIDE);
    const clicked = place(Math.floor(x / CELL), Math.floor(y / CELL));
    if (strengths[clicked] === 0) strengths[clicked] = ADDED;
    else if (clicked === chosen) strengths[clicked] = 0;
    chosen = clicked;
    render();
  });
  onArrowKey(overlay, (dx, dy) => {
    chosen = place((chosen % SIZE) + dx, Math.floor(chosen / SIZE) + dy);
    render();
  });
  slider.addEventListener("input", () => {
    strengths[chosen] = Number(slider.value);
    render();
  });
  byId("pattern-clear", HTMLButtonElement).addEventListener("click", () => {
    strengths.fill(0);
    render();
  });
  drawSet(byId("pattern-all", HTMLCanvasElement), patterns);
  render();
}
