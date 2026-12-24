// "A night scene by day": HDR and turned-up SDR on one TV, while the room gets brighter.

import { byId, text } from "../../../lib/dom";
import { CURVES, WHITE } from "../../../lib/tone";
import { draw, halve, type Lamp, luminances, PEAK } from "./lamp";

/** The brightest the TV can go, in nits. */
const HDR_PEAK = 1000;
const SDR_PEAK = 800;
/** How much of the room's light comes back from white paper and from the TV's glass. */
const PAPER = 0.8;
const GLASS = 0.02;
/** People set a TV well above the paper in the room: white is this many times as bright. */
const ABOVE_PAPER = 4;

/** Names for the light, each up to so many lux. */
const ROOMS: readonly (readonly [number, string])[] = [
  [20, "almost dark"],
  [120, "evening light"],
  [700, "an office"],
  [1500, "daylight"],
  [Infinity, "bright daylight"],
];

const readable = (value: number): string =>
  value.toLocaleString("en", { maximumSignificantDigits: 2 });

export function setUpRoomFigure(lamp: Lamp): void {
  const scene = halve(lamp);
  const levels = luminances(scene);
  const slider = byId("room-light", HTMLInputElement);
  const output = byId("room-light-value", HTMLOutputElement);
  const white = byId("room-white", HTMLElement);
  const summary = byId("room-summary", HTMLElement);
  const hdr = byId("room-hdr", HTMLCanvasElement);
  const sdr = byId("room-sdr", HTMLCanvasElement);
  // What the TV makes of the two files, as shares of the brightest it can go.
  const hdrFile = CURVES.bt2390(PEAK, HDR_PEAK);
  const sdrFile = CURVES.bt2390(PEAK);

  const percentBelow = (nits: number): string =>
    text`${((100 * levels.filter((level) => level < nits).length) / levels.length).toFixed(0)}%`;

  function render(): void {
    const lux = Number((10 ** Number(slider.value)).toPrecision(2));
    // A surface that scatters light evenly shows lux / pi nits, times the part it reflects.
    const paper = (PAPER * lux) / Math.PI;
    const reflection = (GLASS * lux) / Math.PI;
    const sdrWhite = Math.min(SDR_PEAK, Math.max(WHITE, ABOVE_PAPER * paper));

    // Eyes that are used to this room see its paper as white, and the page has to stop there.
    const adapted = Math.max(WHITE, paper);
    const seen = CURVES.bt2390(HDR_PEAK, adapted);
    draw(hdr, scene, (nits) => seen(HDR_PEAK * hdrFile(nits) + reflection));
    draw(sdr, scene, (nits) => seen(sdrWhite * sdrFile(nits) + reflection));

    const name = ROOMS.find(([limit]) => lux < limit)?.[1] ?? "";
    output.value = text`${readable(lux)} lux, ${name}`;
    const drowned = percentBelow(reflection);
    white.textContent = sdrWhite === WHITE ? String(WHITE) : readable(sdrWhite);
    summary.textContent =
      text`The glass reflects ${readable(reflection)} nits of the room. ` +
      (drowned === "0%"
        ? "The whole picture is brighter than that."
        : text`${drowned} of the HDR picture is darker than that, and ${percentBelow((reflection * WHITE) / sdrWhite)} of the SDR one.`);
  }

  slider.addEventListener("input", render);
  render();
}
