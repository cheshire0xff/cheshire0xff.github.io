// The chart of what happens when a decoder leaves out the deblocking filter.

import { byId, clamp, position, text } from "../../../lib/dom";
import { fit, Plot, type Point } from "../../../lib/plot";

/** Luma PSNR of each frame decoded without the filter, measured against the correct decode. */
const QUALITY = [
  42.0, 42.5, 42.6, 42.6, 42.4, 42.3, 42.2, 42.0, 41.8, 41.7, 41.5, 41.4, 41.2,
  41.0, 41.0, 40.9, 40.6, 40.5, 40.5, 40.3, 40.2, 40.0, 40.0, 39.8, 39.7, 39.6,
  39.5, 39.4, 39.3, 39.1, 39.0, 38.8, 38.7, 38.7, 38.5, 38.4, 38.4, 38.4, 38.2,
  38.1, 38.2, 38.0, 38.0, 38.0, 37.8, 37.7, 37.7, 37.5, 37.4, 37.4, 37.4, 37.2,
  37.1, 37.1, 37.0, 36.9, 36.9, 36.9, 36.8, 36.7, 44.1, 44.6, 45.0, 45.0, 45.0,
  44.9, 44.8, 44.6, 44.5, 44.3, 44.1, 43.9, 43.7, 43.5, 43.4, 43.3, 43.1, 43.0,
  42.8, 42.6, 42.5, 42.3, 42.2, 42.1, 42.0, 41.8, 41.7, 41.6, 41.4, 41.3, 41.2,
  41.0, 41.0, 40.8, 40.8, 40.6, 40.5, 40.4, 40.2, 40.1, 40.0, 39.9, 39.8, 39.8,
  39.6, 39.6, 39.5, 39.4, 39.3, 39.1, 39.2, 39.0, 39.0, 38.9, 38.8, 38.8, 38.8,
  38.8, 38.7, 38.7,
];

const LAST = QUALITY.length - 1;
const KEY_FRAME = 60;

export function setUpDriftFigure(): void {
  const root = byId("drift-plot", SVGSVGElement);
  const readout = byId("drift-readout", HTMLElement);
  let plot: Plot | undefined;
  let frame = KEY_FRAME - 1;

  fit(root, 236, (width) => {
    plot = new Plot(
      root,
      { left: 44, right: width - 14, top: 30, bottom: 190 },
      {
        low: 0,
        high: LAST,
        ticks: [0, 20, 40, 60, 80, 100],
        title: "Frame",
      },
      { low: 34, high: 46, ticks: [34, 38, 42, 46], title: "PSNR, dB" },
    );
    render();
  });

  function render(): void {
    if (!plot) return;
    const value = QUALITY[frame] ?? 0;
    plot.clear();
    plot.rule("x", KEY_FRAME, "next I-frame");
    plot.line(
      QUALITY.map((quality, index): Point => [index, quality]),
      "series-1",
    );
    plot.dot([frame, value], "series-1");
    readout.textContent = text`Frame ${frame}: ${value.toFixed(1)} dB from what the encoder meant to show.`;
  }

  const point = (event: PointerEvent): void => {
    if (!plot) return;
    const { width } = root.getBoundingClientRect();
    const { x } = position(event, root, width, 1);
    frame = clamp(Math.round(plot.valueAt(x)), 0, LAST);
    render();
  };
  root.addEventListener("pointermove", point);
  root.addEventListener("pointerdown", point);
}
