// "From light to numbers": one brightness through the SDR, HLG and PQ curves.

import { byId, html, text } from "../../../lib/dom";
import { fit, Plot, type Point } from "../../../lib/plot";
import {
  hlgToNits,
  lightToSrgb,
  nitsToHlg,
  nitsToPq,
  pqToNits,
  srgbToLight,
} from "../../../lib/color";
import { WHITE } from "../../../lib/tone";

const LOW = 0.01;
const HIGH = 10000;
/** The display that the HLG curve is drawn for. */
const HLG_PEAK = 1000;

interface Curve {
  readonly peak: number;
  readonly signal: (nits: number) => number;
  readonly nits: (signal: number) => number;
}

const SDR: Curve = {
  peak: WHITE,
  signal: (nits) => lightToSrgb(nits / WHITE),
  nits: (signal) => WHITE * srgbToLight(signal),
};
const HLG: Curve = {
  peak: HLG_PEAK,
  signal: (nits) => nitsToHlg(nits, HLG_PEAK),
  nits: (signal) => hlgToNits(signal, HLG_PEAK),
};
const PQ: Curve = { peak: HIGH, signal: nitsToPq, nits: pqToNits };

const CURVES = [SDR, HLG, PQ];
const ROWS = [
  { name: "SDR, 8 bits", curve: SDR, bits: 8 },
  { name: "HLG, 10 bits", curve: HLG, bits: 10 },
  { name: "PQ, 10 bits", curve: PQ, bits: 10 },
  { name: "PQ, 8 bits", curve: PQ, bits: 8 },
];

const readable = (nits: number): string =>
  nits.toLocaleString("en", { maximumSignificantDigits: 3 });

export function setUpTransferFigure(): void {
  const slider = byId("transfer-nits", HTMLInputElement);
  const output = byId("transfer-nits-value", HTMLOutputElement);
  const rows = byId("transfer-rows", HTMLTableSectionElement);
  const root = byId("transfer-plot", SVGSVGElement);
  let width = 0;

  function render(): void {
    const nits = 10 ** Number(slider.value);
    output.value = text`${readable(nits)} nits`;
    rows.replaceChildren(
      ...ROWS.map(({ name, curve, bits }) => {
        const cell = (value: string): HTMLTableCellElement =>
          html("td", { class: "num" }, value);
        const cells = ((): string[] => {
          if (nits > curve.peak * 1.0001) return ["too bright", "–", "–"];
          const codes = 2 ** bits - 1;
          const signal = curve.signal(nits);
          const code = Math.min(codes - 1, Math.round(codes * signal));
          const light = curve.nits(code / codes);
          const step = curve.nits((code + 1) / codes) / light - 1;
          return [
            text`${(100 * signal).toFixed(0)}%`,
            Math.round(codes * signal).toLocaleString("en"),
            Number.isFinite(step) ? text`${(100 * step).toFixed(1)}%` : "–",
          ];
        })();
        return html("tr", {}, html("td", {}, name), ...cells.map(cell));
      }),
    );
    if (width === 0) return;
    const plot = new Plot(
      root,
      { left: 48, right: width - 26, top: 30, bottom: 250 },
      {
        low: LOW,
        high: HIGH,
        logarithmic: true,
        ticks:
          width < 440
            ? [0.01, 1, 100, 10000]
            : [0.01, 0.1, 1, 10, 100, 1000, 10000],
        title: "Light, nits",
      },
      {
        low: 0,
        high: 100,
        ticks: [0, 25, 50, 75, 100],
        format: (value) => text`${value}%`,
        title: "Signal",
      },
    );
    plot.rule("x", nits);
    for (const [index, { peak, signal }] of CURVES.entries()) {
      const series = text`series-${index + 1}`;
      const points = Array.from({ length: 101 }, (_, i): Point => {
        const light = LOW * (peak / LOW) ** (i / 100);
        return [light, 100 * signal(light)];
      });
      plot.line(points, series);
      if (nits <= peak) plot.dot([nits, 100 * signal(nits)], series);
    }
  }

  slider.addEventListener("input", render);
  fit(root, 296, (next) => {
    width = next;
    render();
  });
  render();
}
