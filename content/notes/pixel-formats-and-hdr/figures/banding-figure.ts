// "Too few levels": an evening sky with a chosen number of levels, rounded with and without noise.

import { byId, clamp, text } from "../../../lib/dom";
import { paint } from "../../../lib/picture";
import type { Triple } from "../../../lib/color";

const WIDTH = 384;
const HEIGHT = 208;
/** The sky from the top down to the glow at the horizon, as sRGB signals in equal distances. */
const SKY: readonly Triple[] = [
  [0.06, 0.1, 0.25],
  [0.2, 0.23, 0.42],
  [0.5, 0.38, 0.5],
  [0.88, 0.6, 0.46],
];

/** The color of the sky, from 0 for its top to 1 for the brightest place. */
function skyAt(part: number): Triple {
  const at = clamp(part, 0, 1) * (SKY.length - 1);
  const index = Math.min(SKY.length - 2, Math.floor(at));
  const from = SKY[index] ?? [0, 0, 0];
  const to = SKY[index + 1] ?? [0, 0, 0];
  const mix = (channel: 0 | 1 | 2): number =>
    from[channel] + (at - index) * (to[channel] - from[channel]);
  return [mix(0), mix(1), mix(2)];
}

export function setUpBandingFigure(): void {
  const slider = byId("banding-levels", HTMLInputElement);
  const output = byId("banding-levels-value", HTMLOutputElement);
  const sky = Array.from({ length: WIDTH * HEIGHT }, (_, index) => {
    const x = (index % WIDTH) / WIDTH - 0.5;
    const y = Math.floor(index / WIDTH) / HEIGHT;
    return skyAt(1.25 - Math.hypot(0.9 * x, 1.2 - y));
  });
  // The same noise at every setting, so that only the levels change with the slider.
  const noise = Float32Array.from(
    { length: 3 * WIDTH * HEIGHT },
    () => Math.random() - 0.5,
  );

  function render(): void {
    // The slider moves in equal ratios, up to the 220 levels of 8-bit video.
    const steps = Math.round(2 ** Number(slider.value)) - 1;
    output.value = text`${steps + 1}`;
    for (const [id, strength] of [
      ["banding-rounded", 0],
      ["banding-dithered", 1],
    ] as const) {
      paint(byId(id, HTMLCanvasElement), WIDTH, HEIGHT, (index) => {
        const color = sky[index] ?? [0, 0, 0];
        const level = (channel: 0 | 1 | 2): number => {
          const shift = strength * (noise[3 * index + channel] ?? 0);
          const step = Math.round(steps * color[channel] + shift);
          return (255 * clamp(step, 0, steps)) / steps;
        };
        return [level(0), level(1), level(2)];
      });
    }
  }

  slider.addEventListener("input", render);
  render();
}
