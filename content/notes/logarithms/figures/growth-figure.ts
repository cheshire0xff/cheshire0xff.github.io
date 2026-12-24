// "The same money on two axes": three rates of growth on a normal and on a log axis.

import {
  byId,
  choice,
  clamp,
  onArrowKey,
  position,
  svg,
  text,
} from "../../../lib/dom";
import { type Axis, fit, Plot, type Point } from "../../../lib/plot";

const START = 1000;
const YEARS = 40;
const HIGH = 50000;
const RATES = [3, 7, 10];

type View = "even" | "log";

const VIEWS: Readonly<Record<View, { axis: Axis; summary: string }>> = {
  even: {
    axis: {
      low: 0,
      high: HIGH,
      ticks: [0, 10000, 20000, 30000, 40000, 50000],
      title: "Money",
    },
    summary:
      "Every line bends upward, and the first years look almost flat, although the percentage never changes.",
  },
  log: {
    axis: {
      low: START,
      high: HIGH,
      logarithmic: true,
      ticks: [1000, 2000, 5000, 10000, 20000, 50000],
      title: "Money",
    },
    summary:
      "Every line is straight, and the larger the percentage, the steeper it is.",
  },
};

const moneyAfter = (years: number, rate: number): number =>
  START * (1 + rate / 100) ** years;

export function setUpGrowthFigure(): void {
  const root = byId("growth-plot", SVGSVGElement);
  const summary = byId("growth-summary", HTMLElement);
  let view: View = "even";
  let year = YEARS;
  let width = 0;
  let plot: Plot | undefined;

  function render(): void {
    const values = RATES.map(
      (rate) =>
        text`${Math.round(moneyAfter(year, rate)).toLocaleString("en")} at ${rate}%`,
    );
    summary.textContent = text`${VIEWS[view].summary} After ${year} ${year === 1 ? "year" : "years"}: ${values.join(", ")}.`;
    if (width === 0) return;
    plot = new Plot(
      root,
      { left: 54, right: width - 44, top: 30, bottom: 236 },
      { low: 0, high: YEARS, ticks: [0, 10, 20, 30, 40], title: "Years" },
      VIEWS[view].axis,
    );
    plot.rule("x", year);
    for (const [index, rate] of RATES.entries()) {
      const series = text`series-${index + 1}`;
      plot.line(
        Array.from({ length: YEARS + 1 }, (_, at): Point => [
          at,
          moneyAfter(at, rate),
        ]),
        series,
      );
      plot.dot([year, moneyAfter(year, rate)], series);
      root.append(
        svg(
          "text",
          {
            x: width - 34,
            y: plot.y(moneyAfter(YEARS, rate)) + 4,
            class: "plot-label",
          },
          text`${rate}%`,
        ),
      );
    }
  }

  const point = (event: PointerEvent): void => {
    if (!plot) return;
    const { x } = position(event, root, width, 1);
    year = clamp(Math.round(plot.valueAt(x)), 0, YEARS);
    render();
  };
  root.addEventListener("pointermove", point);
  root.addEventListener("pointerdown", point);
  onArrowKey(root, (right) => {
    year = clamp(year + right, 0, YEARS);
    render();
  });

  choice(
    {
      even: byId("growth-even", HTMLButtonElement),
      log: byId("growth-log", HTMLButtonElement),
    },
    (value: View) => {
      view = value;
      render();
    },
  );
  fit(root, 282, (next) => {
    width = next;
    render();
  });
  render();
}
