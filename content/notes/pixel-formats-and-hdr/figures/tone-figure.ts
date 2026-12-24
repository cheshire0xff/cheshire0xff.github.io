// "Fit an HDR scene into SDR": a rendered scene through different tone curves.

import { byId, choice, text, toggle } from "../../../lib/dom";
import { paint } from "../../../lib/picture";
import { fit, Plot, type Point } from "../../../lib/plot";
import {
  clamp01,
  lightToSrgb,
  mapTriple,
  srgbToLight,
  type Triple,
} from "../../../lib/color";
import { PEAK, type Scene } from "./scene";
import { CURVES, WHITE } from "../../../lib/tone";

type Kind = keyof typeof CURVES;

/** The curves, each with the color that has its place in this list. */
const KINDS: readonly Kind[] = ["scale", "reinhard", "hable", "bt2390"];

const LOW = 0.1;
const HIGH = 10000;
const BINS = 50;
/** Marks on the chart's vertical axis. Their places follow the signal, so the look. */
const SHARES = [0, 0.05, 0.2, 0.5, 1];

export function setUpToneFigure({ width, height, light }: Scene): void {
  const canvas = byId("tone-picture", HTMLCanvasElement);
  const slider = byId("tone-peak", HTMLInputElement);
  const output = byId("tone-peak-value", HTMLOutputElement);
  const root = byId("tone-plot", SVGSVGElement);
  const summary = byId("tone-summary", HTMLElement);
  const colorAt = (index: number): Triple => [
    light[3 * index] ?? 0,
    light[3 * index + 1] ?? 0,
    light[3 * index + 2] ?? 0,
  ];
  let kind: Kind = "scale";
  let isMarked = false;
  let plotWidth = 0;

  // How much of the picture has each brightness, by its strongest channel.
  const counts = Array.from({ length: BINS }, () => 0);
  for (let i = 0; i < width * height; i++) {
    const part = Math.log(Math.max(...colorAt(i)) / LOW) / Math.log(HIGH / LOW);
    const bin = Math.min(BINS - 1, Math.max(0, Math.floor(BINS * part)));
    counts[bin] = (counts[bin] ?? 0) + 1;
  }
  const most = Math.max(...counts);
  const histogram = counts.map((count, bin): Point => [
    LOW * (HIGH / LOW) ** ((bin + 0.5) / BINS),
    (0.4 * count) / most,
  ]);

  /** The slider runs from paper white to the scene's peak in equal ratios. */
  const chosenPeak = (): number =>
    Math.round((WHITE * (PEAK / WHITE) ** (Number(slider.value) / 100)) / 10) *
    10;

  function render(): void {
    const peak = slider.value === "0" ? WHITE : chosenPeak();
    output.value = text`${peak.toLocaleString("en")} nits`;
    const curve = CURVES[kind](peak);
    let clipped = 0;
    paint(canvas, width, height, (index) => {
      const color = colorAt(index);
      if (Math.max(...color) > peak) {
        clipped++;
        const isStripe = (index + Math.floor(index / width)) % 6 < 3;
        if (isMarked && isStripe) return [0, 0, 0];
      }
      return mapTriple(color, (nits) =>
        Math.round(255 * lightToSrgb(clamp01(curve(nits)))),
      );
    });
    const share = (100 * clipped) / (width * height);
    summary.textContent = text`White paper gets ${percent(curve(WHITE))} of the screen's light. ${share === 0 ? "Nothing" : text`${share.toFixed(0)}% of the picture`} is clipped.`;
    drawPlot(peak);
  }

  function drawPlot(peak: number): void {
    if (plotWidth === 0) return;
    const plot = new Plot(
      root,
      { left: 48, right: plotWidth - 26, top: 30, bottom: 230 },
      {
        low: LOW,
        high: HIGH,
        logarithmic: true,
        ticks: [0.1, 1, 10, 100, 1000, 10000],
        title: "Light in the scene, nits",
      },
      {
        low: 0,
        high: 1,
        ticks: SHARES.map(lightToSrgb),
        format: (signal) => percent(srgbToLight(signal)),
        title: "Light on the screen",
      },
    );
    // Every curve turns a corner at the peak, so that level is one of the points.
    const levels = Array.from(
      { length: 121 },
      (_, i) => LOW * (HIGH / LOW) ** (i / 120),
    )
      .concat(peak)
      .sort((a, b) => a - b);
    const points = (curve: (nits: number) => number): Point[] =>
      levels.map((nits) => [nits, lightToSrgb(clamp01(curve(nits)))]);
    const top: Point[] = [
      [peak, 1],
      [HIGH, 1],
    ];
    plot.area(top, "plot-clipped");
    plot.name("clipped", peak, HIGH);
    plot.area(histogram, "plot-area");
    plot.rule("x", WHITE, "white paper", "bottom");
    plot.rule("x", peak, "P", "above");
    plot.line(points(CURVES.scale(WHITE)), "is-reference");
    const draw = (name: Kind, look = ""): void => {
      const color = `series-${String(KINDS.indexOf(name))}`;
      plot.line(points(CURVES[name](peak)), `${color} ${look}`);
      if (look)
        plot.dot([WHITE, lightToSrgb(CURVES[name](peak)(WHITE))], color);
    };
    for (const name of KINDS) if (name !== kind) draw(name);
    draw(kind, "is-chosen");
  }

  choice<Kind>(
    {
      scale: byId("tone-scale", HTMLButtonElement),
      reinhard: byId("tone-reinhard", HTMLButtonElement),
      hable: byId("tone-hable", HTMLButtonElement),
      bt2390: byId("tone-bt2390", HTMLButtonElement),
    },
    (value) => {
      kind = value;
      render();
    },
  );
  toggle(byId("tone-mark", HTMLButtonElement), (isOn) => {
    isMarked = isOn;
    render();
  });
  slider.addEventListener("input", render);
  fit(root, 276, (next) => {
    plotWidth = next;
    render();
  });
}

const percent = (light: number): string => text`${(100 * light).toFixed(0)}%`;
