// "Find the motion": one block's vector, the error of every other vector, and the whole frame.

import {
  Background,
  byId,
  choice,
  clamp,
  onArrowKey,
  onThemeChange,
  position,
  svg,
  text,
} from "../../../lib/dom";
import { context2d, paint, paintGray } from "../../../lib/picture";
import { createPlane, type Plane } from "../../../lib/plane";
import {
  differenceFrom,
  RANGE,
  Reference,
  search,
  type Match,
  type Vector,
} from "./motion";

const SIZE = 16;
const STILL: Vector = { x: 0, y: 0 };
/** Whole-pixel vectors in the map, along each side. */
const SIDE = 2 * RANGE + 1;

type View = "frame" | "previous" | "still" | "moved";

export function setUpMotionFigure(
  previous: ImageData,
  current: ImageData,
  previousLuma: Plane,
  luma: Plane,
): void {
  const { width, height } = luma;
  const columns = width / SIZE;
  const rows = height / SIZE;
  const canvas = byId("motion-picture", HTMLCanvasElement);
  const overlay = byId("motion-overlay", SVGSVGElement);
  const across = byId("motion-x", HTMLInputElement);
  const acrossValue = byId("motion-x-value", HTMLOutputElement);
  const down = byId("motion-y", HTMLInputElement);
  const downValue = byId("motion-y-value", HTMLOutputElement);
  const wanted = byId("motion-wanted", HTMLCanvasElement);
  const found = byId("motion-found", HTMLCanvasElement);
  const residualView = byId("motion-residual", HTMLCanvasElement);
  const map = byId("motion-map", HTMLCanvasElement);
  const mapOverlay = byId("motion-map-overlay", SVGSVGElement);
  const summary = byId("motion-summary", HTMLElement);
  const frameSummary = byId("motion-frame-summary", HTMLElement);

  const field = svg("path", { class: "motion-field" });
  const source = svg("rect", {
    width: SIZE,
    height: SIZE,
    class: "picture-marker from",
  });
  const link = svg("line", { class: "motion-link" });
  const marker = svg("rect", {
    width: SIZE,
    height: SIZE,
    class: "picture-marker",
  });
  overlay.append(field, source, link, marker);
  const mapMarker = svg("circle", { r: 1.1, class: "motion-spot" });
  mapOverlay.append(mapMarker);

  const reference = new Reference(previousLuma);
  const matches: Match[] = [];
  const predicted = createPlane(width, height);
  let column = 14;
  let row = 9;
  let vector: Vector = STILL;
  let view: View = "frame";

  choice<View>(
    {
      frame: byId("motion-view-frame", HTMLButtonElement),
      previous: byId("motion-view-previous", HTMLButtonElement),
      still: byId("motion-view-still", HTMLButtonElement),
      moved: byId("motion-view-moved", HTMLButtonElement),
    },
    (value) => {
      view = value;
      renderFrame();
    },
  );

  const average = (sum: number, pixels: number): string =>
    (sum / pixels).toFixed(1);

  function renderFrame(): void {
    const against = (other: Plane): void => {
      paintGray(
        canvas,
        width,
        height,
        (index) =>
          128 + 3 * ((luma.data[index] ?? 0) - (other.data[index] ?? 0)),
      );
    };
    const copy = ({ data }: ImageData): void => {
      paint(canvas, width, height, (index) => [
        data[4 * index] ?? 0,
        data[4 * index + 1] ?? 0,
        data[4 * index + 2] ?? 0,
      ]);
    };
    if (view === "frame") copy(current);
    else if (view === "previous") copy(previous);
    else against(view === "still" ? previousLuma : predicted);
    field.setAttribute("visibility", view === "moved" ? "visible" : "hidden");
  }

  function renderBlock(): void {
    const x = column * SIZE;
    const y = row * SIZE;
    const from = { x: x + vector.x / 4, y: y + vector.y / 4 };
    marker.setAttribute("x", String(x));
    marker.setAttribute("y", String(y));
    source.setAttribute("x", String(from.x));
    source.setAttribute("y", String(from.y));
    link.setAttribute("x1", String(x + SIZE / 2));
    link.setAttribute("y1", String(y + SIZE / 2));
    link.setAttribute("x2", String(from.x + SIZE / 2));
    link.setAttribute("y2", String(from.y + SIZE / 2));
    mapMarker.setAttribute("cx", String(vector.x / 4 + RANGE + 0.5));
    mapMarker.setAttribute("cy", String(vector.y / 4 + RANGE + 0.5));
    across.value = String(vector.x / 4);
    down.value = String(vector.y / 4);
    acrossValue.value = signed(vector.x / 4);
    downValue.value = signed(vector.y / 4);

    const prediction = reference.fetch(x, y, SIZE, vector);
    const own = (index: number): number =>
      luma.data[(y + Math.floor(index / SIZE)) * width + x + (index % SIZE)] ??
      0;
    paintGray(wanted, SIZE, SIZE, own);
    paintGray(found, SIZE, SIZE, (index) => prediction[index] ?? 0);
    paintGray(
      residualView,
      SIZE,
      SIZE,
      (index) => 128 + 3 * (own(index) - (prediction[index] ?? 0)),
    );
    const error = (candidate: Vector): string =>
      average(
        differenceFrom(
          luma,
          x,
          y,
          SIZE,
          reference.fetch(x, y, SIZE, candidate),
        ),
        SIZE * SIZE,
      );
    const match = matches[row * columns + column];
    summary.textContent =
      text`With this vector, the prediction is off by ${error(vector)} per pixel. With no motion, it is off by ${error(STILL)}.` +
      (match
        ? text` The search gets it down to ${error(match.whole)} with whole pixels and ${error(match.quarter)} with quarter pixels.`
        : "");
  }

  /** The error of every whole-pixel vector for this block: the brighter, the better. */
  function renderMap(): void {
    const errors = Array.from({ length: SIDE * SIDE }, (_, index) =>
      reference.error(
        luma,
        column * SIZE,
        row * SIZE,
        SIZE,
        (index % SIDE) - RANGE,
        Math.floor(index / SIDE) - RANGE,
      ),
    );
    const lowest = Math.min(...errors);
    const highest = Math.max(...errors);
    const context = context2d(map);
    map.width = SIDE;
    map.height = SIDE;
    context.fillStyle = getComputedStyle(map).color;
    errors.forEach((error, index) => {
      const badness = (error - lowest) / Math.max(1, highest - lowest);
      context.globalAlpha = (1 - Math.sqrt(badness)) ** 2;
      context.fillRect(index % SIDE, Math.floor(index / SIDE), 1, 1);
    });
  }

  /** Finds every block's vector, as an encoder would, then predicts the whole frame. */
  function* searchFrame(): Generator<undefined, void> {
    for (let index = 0; index < columns * rows; index++) {
      const x = (index % columns) * SIZE;
      const y = Math.floor(index / columns) * SIZE;
      const near = matches[index % columns > 0 ? index - 1 : index - columns];
      const match = search(luma, reference, x, y, SIZE, near?.quarter ?? STILL);
      matches.push(match);
      reference.fetch(x, y, SIZE, match.quarter).forEach((value, i) => {
        predicted.data[(y + Math.floor(i / SIZE)) * width + x + (i % SIZE)] =
          value;
      });
      yield;
    }
    field.setAttribute(
      "d",
      matches
        .map(({ quarter }, index) => {
          const x = ((index % columns) + 0.5) * SIZE;
          const y = (Math.floor(index / columns) + 0.5) * SIZE;
          return text`M${x} ${y}l${quarter.x / 4} ${quarter.y / 4}`;
        })
        .join(""),
    );
    const total = (other: Plane): number =>
      luma.data.reduce(
        (sum, value, index) => sum + Math.abs(value - (other.data[index] ?? 0)),
        0,
      );
    const pixels = width * height;
    frameSummary.textContent = text`On a brightness scale from 0 to 255, each pixel differs from the previous frame by ${average(total(previousLuma), pixels)} on average. After motion compensation, ${average(total(predicted), pixels)} is left to code.`;
    renderFrame();
    renderBlock();
  }

  function select(newColumn: number, newRow: number): void {
    column = clamp(newColumn, 0, columns - 1);
    row = clamp(newRow, 0, rows - 1);
    renderMap();
    renderBlock();
  }

  function point(next: Vector): void {
    vector = next;
    renderBlock();
  }

  overlay.addEventListener("click", (event) => {
    const { x, y } = position(event, overlay, width, height);
    select(Math.floor(x / SIZE), Math.floor(y / SIZE));
  });
  onArrowKey(overlay, (dx, dy) => {
    select(column + dx, row + dy);
  });
  mapOverlay.addEventListener("click", (event) => {
    const { x, y } = position(event, mapOverlay, SIDE, SIDE);
    point({
      x: 4 * clamp(Math.floor(x) - RANGE, -RANGE, RANGE),
      y: 4 * clamp(Math.floor(y) - RANGE, -RANGE, RANGE),
    });
  });
  const slide = (): void => {
    point({ x: 4 * Number(across.value), y: 4 * Number(down.value) });
  };
  across.addEventListener("input", slide);
  down.addEventListener("input", slide);
  byId("motion-none", HTMLButtonElement).addEventListener("click", () => {
    point(STILL);
  });
  byId("motion-whole", HTMLButtonElement).addEventListener("click", () => {
    point(matches[row * columns + column]?.whole ?? vector);
  });
  byId("motion-quarter", HTMLButtonElement).addEventListener("click", () => {
    point(matches[row * columns + column]?.quarter ?? vector);
  });
  onThemeChange(renderMap);
  renderFrame();
  select(column, row);
  new Background().start(searchFrame());
}

const signed = (value: number): string =>
  value < 0 ? `−${String(-value)}` : String(value);
