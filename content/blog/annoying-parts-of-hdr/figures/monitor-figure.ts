// "HDR without HDR": the scene as SDR pictures whose 255 stands for more and more light.

import { lightToSrgb } from "../../../lib/color";
import { byId, text } from "../../../lib/dom";
import { CURVES, WHITE } from "../../../lib/tone";
import { draw, type Lamp, PEAK } from "./lamp";

export function setUpMonitorFigure(lamp: Lamp): void {
  const slider = byId("monitor-nits", HTMLInputElement);
  const output = byId("monitor-nits-value", HTMLOutputElement);
  const summary = byId("monitor-summary", HTMLElement);
  const canvas = byId("monitor-picture", HTMLCanvasElement);
  const full = byId("monitor-full", HTMLButtonElement);

  function render(): void {
    const brightest = Number(slider.value);
    const curve = CURVES.bt2390(PEAK, brightest);
    draw(canvas, lamp, curve);
    output.value = text`${brightest.toLocaleString("en")} nits`;
    const paper = curve(WHITE);
    summary.textContent = text`White paper is at ${(255 * lightToSrgb(paper)).toFixed(0)} and the lamp at 255, which is ${(1 / paper).toFixed(1)} times as bright.`;
  }

  slider.addEventListener("input", render);
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener("click", () => {
    canvas.requestFullscreen().catch((error: unknown) => {
      console.error(error);
    });
  });
  render();
}
