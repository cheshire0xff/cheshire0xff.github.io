// "One number, three rulers": the logs of a number as steps on rulers with the bases 2, e and 10.

import { byId, svg, text } from "../../../lib/dom";
import { fit } from "../../../lib/plot";

/** The number at the right end of the rulers. */
const HIGH = 1000;
const LEFT = 16;
const ROW = 86;

interface Ruler {
  readonly name: string;
  readonly base: number;
  readonly step: string;
  readonly log: (value: number) => number;
}

const RULERS: readonly Ruler[] = [
  { name: "log₂", base: 2, step: "× 2", log: Math.log2 },
  { name: "ln", base: Math.E, step: "× e", log: Math.log },
  { name: "log₁₀", base: 10, step: "× 10", log: Math.log10 },
];

const readable = (value: number): string =>
  value.toLocaleString("en", { maximumSignificantDigits: 3 });

/** A log with two decimals, or as a whole number if it is one. */
function readableLog(value: number): string {
  const whole = Math.round(value);
  return Math.abs(value - whole) < 1e-9 ? String(whole) : value.toFixed(2);
}

/** The number at a place on the slider: a power of 2 if one is close, or else two digits. */
function numberAt(place: number): number {
  const exact = 10 ** place;
  const power = 2 ** Math.round(Math.log2(exact));
  const isClose = Math.abs(Math.log10(power / exact)) < 0.006;
  return isClose ? power : Number(exact.toPrecision(2));
}

export function setUpRulerFigure(): void {
  const slider = byId("ruler-number", HTMLInputElement);
  const output = byId("ruler-number-value", HTMLOutputElement);
  const summary = byId("ruler-summary", HTMLElement);
  const root = byId("ruler-plot", SVGSVGElement);
  let width = 0;

  const place = (value: number): number =>
    LEFT + (Math.log(value) / Math.log(HIGH)) * (width - 2 * LEFT - 4);

  function draw(
    { name, base, log }: Ruler,
    line: number,
    number: number,
  ): SVGGElement {
    const group = svg("g");
    group.append(
      svg(
        "text",
        { x: LEFT, y: line - 32, class: "plot-label ruler-title" },
        text`${name} ${readable(number)} = ${readableLog(log(number))}`,
      ),
      svg("line", {
        x1: LEFT,
        x2: place(HIGH),
        y1: line,
        y2: line,
        class: "plot-axis",
      }),
      svg("line", {
        x1: LEFT,
        x2: place(number),
        y1: line,
        y2: line,
        class: "ruler-length",
      }),
    );
    for (let count = 0; base ** count <= HIGH * 1.001; count++) {
      const x = place(base ** count);
      const mark = (y: number, className: string, content: string): void => {
        group.append(
          svg(
            "text",
            { x, y, class: className, "text-anchor": "middle" },
            content,
          ),
        );
      };
      group.append(
        svg("line", {
          x1: x,
          x2: x,
          y1: line - 6,
          y2: line + 6,
          class: "plot-axis",
        }),
      );
      mark(line - 12, "plot-label", readable(base ** count));
      mark(line + 20, "plot-label ruler-count", String(count));
    }
    return group;
  }

  function render(): void {
    const number = numberAt(Number(slider.value));
    output.value = readable(number);
    const steps = RULERS.map(({ log, step }) => {
      const count = readableLog(log(number));
      return text`${count} ${count === "1" ? "step" : "steps"} of ${step}`;
    });
    summary.textContent = text`From 1 to ${readable(number)}, it is ${steps.slice(0, -1).join(", ")} or ${steps.at(-1) ?? ""}.`;
    if (width === 0) return;
    const at = place(number);
    root.replaceChildren(
      svg("line", {
        x1: at,
        x2: at,
        y1: 34,
        y2: RULERS.length * ROW - 6,
        class: "plot-rule",
      }),
      ...RULERS.map((ruler, index) => draw(ruler, index * ROW + 56, number)),
    );
  }

  slider.addEventListener("input", render);
  fit(root, RULERS.length * ROW + 2, (next) => {
    width = next;
    render();
  });
  render();
}
