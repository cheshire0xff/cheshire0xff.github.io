// "One file, every display": an SDR picture and a gain map, combined for the display in use.

import { byId, clamp, text } from "../../../lib/dom";
import { context2d, paint, paintGray } from "../../../lib/picture";
import { fit, Plot, type Point } from "../../../lib/plot";
import { BT709, clamp01, lightToSrgb } from "../../../lib/color";
import { PEAK, type Scene } from "./scene";
import { CURVES, WHITE } from "../../../lib/tone";

/** Keeps the ratio of two dark pixels from exploding; Ultra HDR's default. */
const OFFSET = 1 / 64;
/** The top of Windows' slider for SDR brightness, in nits. */
const BRIGHTEST_WHITE = 480;
const LOW = 0.1;
const HIGH = 10000;

export function setUpGainFigure({ width, height, light }: Scene): void {
  const picture = byId("gain-picture", HTMLCanvasElement);
  const map = byId("gain-map", HTMLCanvasElement);
  const peakSlider = byId("gain-peak", HTMLInputElement);
  const peakOutput = byId("gain-peak-value", HTMLOutputElement);
  const whiteSlider = byId("gain-white", HTMLInputElement);
  const whiteOutput = byId("gain-white-value", HTMLOutputElement);
  const root = byId("gain-plot", SVGSVGElement);
  const summary = byId("gain-summary", HTMLElement);
  let plotWidth = 0;

  // The SDR picture is the scene through BT.2390's curve. Both are shares of paper white here.
  const curve = CURVES.bt2390(PEAK);
  const base = light.map(curve);
  const brightness = (channels: Float32Array, index: number): number =>
    BT709.red * (channels[3 * index] ?? 0) +
    (1 - BT709.red - BT709.blue) * (channels[3 * index + 1] ?? 0) +
    BT709.blue * (channels[3 * index + 2] ?? 0);
  const stops = Float32Array.from({ length: width * height }, (_, index) =>
    Math.max(
      0,
      Math.log2(
        (brightness(light, index) / WHITE + OFFSET) /
          (brightness(base, index) + OFFSET),
      ),
    ),
  );
  const most = stops.reduce((top, value) => Math.max(top, value));
  const brightest = stops.indexOf(most);
  const row = Math.floor(brightest / width);

  /** Brightness of a pixel, in shares of SDR white, with part of the map applied. */
  const combine = (index: number, weight: number): number =>
    (brightness(base, index) + OFFSET) * 2 ** (weight * (stops[index] ?? 0)) -
    OFFSET;

  paint(picture, width, height, (index) => {
    const channel = (offset: number): number =>
      Math.round(255 * lightToSrgb(clamp01(base[3 * index + offset] ?? 0)));
    return [channel(0), channel(1), channel(2)];
  });
  paintGray(map, width, height, (index) => (255 * (stops[index] ?? 0)) / most);
  for (const canvas of [picture, map]) {
    const context = context2d(canvas);
    context.fillStyle = "#54e0e8";
    context.fillRect(0, row, width, 1);
  }

  function render(): void {
    const peak = Math.round(10 ** Number(peakSlider.value) / 50) * 50;
    // White can't be brighter than the peak. The slider moves its value along with its limit.
    whiteSlider.max = String(Math.min(BRIGHTEST_WHITE, peak));
    const white = Number(whiteSlider.value);
    const headroom = Math.max(0, Math.log2(peak / white));
    const weight = clamp(headroom / most, 0, 1);
    peakOutput.value = text`${peak.toLocaleString("en")} nits`;
    whiteOutput.value = text`${white} nits`;
    const lamp = Math.round(Math.min(peak, white * combine(brightest, weight)));
    summary.textContent =
      text`This display can go ${headroom.toFixed(1)} stops above its SDR white. The map was made for ${most.toFixed(1)}, so ` +
      (weight === 1
        ? "all of it is applied."
        : weight === 0
          ? "none of it is applied, and the display shows the SDR picture."
          : text`${(100 * weight).toFixed(0)}% of it is applied.`) +
      text` The brightest stripe shows at ${lamp.toLocaleString("en")} nits.`;
    if (plotWidth === 0) return;
    const plot = new Plot(
      root,
      { left: 58, right: plotWidth - 16, top: 30, bottom: 250 },
      { low: 0, high: width - 1, ticks: [], title: "Along the marked line" },
      {
        low: LOW,
        high: HIGH,
        logarithmic: true,
        ticks: [0.1, 1, 10, 100, 1000, 10000],
        title: "Light on this display, nits",
      },
    );
    const line = (share: number, limit = Infinity): Point[] =>
      Array.from({ length: width }, (_, x): Point => [
        x,
        Math.min(limit, white * combine(row * width + x, share)),
      ]);
    plot.rule("y", peak, "peak");
    plot.line(line(1), "series-3");
    plot.line(line(0), "series-2");
    plot.line(line(weight, peak), "series-1");
  }

  peakSlider.addEventListener("input", render);
  whiteSlider.addEventListener("input", render);
  fit(root, 296, (next) => {
    plotWidth = next;
    render();
  });
  render();
}
