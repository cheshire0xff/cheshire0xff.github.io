// Line charts drawn as SVG. Colors and type come from the site's stylesheet (.plot-*).

import { svg } from "./dom";

export interface Axis {
  readonly low: number;
  readonly high: number;
  readonly logarithmic?: boolean;
  readonly ticks: readonly number[];
  readonly format?: (value: number) => string;
  readonly title: string;
}

/** The part of the drawing between the axes. */
export interface Frame {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export type Point = readonly [number, number];

/** Draws now, and again when the width changes. The unit is a CSS pixel, so text keeps its size. */
export function fit(
  root: SVGSVGElement,
  height: number,
  draw: (width: number) => void,
): void {
  root.style.height = `${String(height)}px`;
  new ResizeObserver(() => {
    const { width } = root.getBoundingClientRect();
    if (width === 0) return;
    root.setAttribute("viewBox", `0 0 ${width.toFixed(0)} ${String(height)}`);
    draw(width);
  }).observe(root);
}

export class Plot {
  /** Lines and markers, clipped to the frame. */
  readonly marks = svg("g");
  private readonly labels = svg("g");

  constructor(
    root: SVGSVGElement,
    private readonly frame: Frame,
    private readonly horizontal: Axis,
    private readonly vertical: Axis,
  ) {
    root.replaceChildren(this.grid(), this.marks, this.labels);
  }

  x(value: number): number {
    const { left, right } = this.frame;
    return left + share(value, this.horizontal) * (right - left);
  }

  y(value: number): number {
    const { top, bottom } = this.frame;
    return bottom - share(value, this.vertical) * (bottom - top);
  }

  /** The horizontal value under a place in the drawing. */
  valueAt(x: number): number {
    const { left, right } = this.frame;
    const { low, high, logarithmic = false } = this.horizontal;
    const part = Math.min(1, Math.max(0, (x - left) / (right - left)));
    return logarithmic ? low * (high / low) ** part : low + (high - low) * part;
  }

  clear(): void {
    this.marks.replaceChildren();
    this.labels.replaceChildren();
  }

  line(points: readonly Point[], className: string): void {
    const path = points
      .map(([x, y]) => `${this.x(x).toFixed(1)},${this.y(y).toFixed(1)}`)
      .join(" ");
    this.marks.append(
      svg("polyline", { points: path, class: `plot-line ${className}` }),
    );
  }

  /** The shape between a line and the bottom of the frame. */
  area(points: readonly Point[], className: string): void {
    const { bottom } = this.frame;
    const corners = points.map(
      ([x, y]) => `${this.x(x).toFixed(1)},${this.y(y).toFixed(1)}`,
    );
    const [first, last] = [points[0]?.[0] ?? 0, points.at(-1)?.[0] ?? 0];
    corners.push(
      `${this.x(last).toFixed(1)},${String(bottom)}`,
      `${this.x(first).toFixed(1)},${String(bottom)}`,
    );
    this.marks.append(
      svg("polygon", { points: corners.join(" "), class: className }),
    );
  }

  dot([x, y]: Point, className: string): void {
    this.marks.append(
      svg("circle", {
        cx: this.x(x),
        cy: this.y(y),
        r: 5,
        class: `plot-dot ${className}`,
      }),
    );
  }

  /** Words between two horizontal values, left out where they don't fit. */
  name(words: string, from: number, to: number): void {
    const [start, end] = [this.x(from), this.x(to)];
    const text = label(words, (start + end) / 2, this.frame.top + 18, "middle");
    this.labels.append(text);
    if (text.getComputedTextLength() > end - start - 8) text.remove();
  }

  /** A line across the frame at one value, with its name. */
  rule(
    axis: "x" | "y",
    value: number,
    name = "",
    place: "above" | "top" | "bottom" = "top",
  ): void {
    const { left, right, top, bottom } = this.frame;
    const at = axis === "x" ? this.x(value) : this.y(value);
    this.marks.append(
      axis === "x"
        ? svg("line", {
            x1: at,
            x2: at,
            y1: top,
            y2: bottom,
            class: "plot-rule",
          })
        : svg("line", {
            x1: left,
            x2: right,
            y1: at,
            y2: at,
            class: "plot-rule",
          }),
    );
    if (!name) return;
    if (place === "above") {
      const above = label(name, at, top - 8, "middle");
      above.classList.add("is-strong");
      this.labels.append(above);
      return;
    }
    const isRight = place === "top" && at > (left + right) / 2;
    this.labels.append(
      axis === "x"
        ? label(
            name,
            isRight ? at - 6 : at + 6,
            place === "top" ? top + 14 : bottom - 26,
            isRight ? "end" : "start",
          )
        : label(name, left + 6, at - 6, "start"),
    );
  }

  private grid(): SVGGElement {
    const { left, right, top, bottom } = this.frame;
    const group = svg("g");
    for (const tick of this.horizontal.ticks) {
      const x = this.x(tick);
      group.append(
        svg("line", { x1: x, x2: x, y1: top, y2: bottom, class: "plot-grid" }),
        label(format(this.horizontal, tick), x, bottom + 18, "middle"),
      );
    }
    for (const tick of this.vertical.ticks) {
      const y = this.y(tick);
      group.append(
        svg("line", { x1: left, x2: right, y1: y, y2: y, class: "plot-grid" }),
        label(format(this.vertical, tick), left - 8, y + 4, "end"),
      );
    }
    group.append(
      label(this.horizontal.title, (left + right) / 2, bottom + 38, "middle"),
      label(this.vertical.title, 8, top - 12, "start"),
    );
    return group;
  }
}

const format = (axis: Axis, value: number): string =>
  axis.format ? axis.format(value) : value.toLocaleString("en");

function share(value: number, axis: Axis): number {
  const { low, high, logarithmic = false } = axis;
  const part = logarithmic
    ? Math.log(Math.max(value, low) / low) / Math.log(high / low)
    : (value - low) / (high - low);
  return Math.min(1, Math.max(0, part));
}

const label = (
  content: string,
  x: number,
  y: number,
  anchor: string,
): SVGTextElement =>
  svg("text", { x, y, "text-anchor": anchor, class: "plot-label" }, content);
