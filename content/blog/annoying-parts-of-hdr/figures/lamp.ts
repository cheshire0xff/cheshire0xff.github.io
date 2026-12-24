// The lamp scene in nits. It is stored like a photo with a gain map: a normal picture, and a
// second one that says how much brighter each pixel really is.

import {
  BT709,
  clamp01,
  lightToSrgb,
  nitsToPq,
  pqToNits,
  srgbToLight,
  toYcc,
} from "../../../lib/color";
import { loadPicture } from "../../../lib/picture";
import { WHITE } from "../../../lib/tone";

/** What white means in the gain map, in stops, and the offset it was made with. */
const MOST_STOPS = 4.5;
const OFFSET = 1 / 64;
/** The brightest stripe of the lamp, in nits. */
export const PEAK = 4000;

/** Red, green and blue of each pixel, as PQ codes with 12 bits. */
export interface Lamp {
  readonly width: number;
  readonly height: number;
  readonly codes: Uint16Array;
}

const CODES = 4096;
/** Hides the steps between the 256 levels of the canvas, which show in the dark. */
const NOISE = Float32Array.from({ length: 65536 }, () => Math.random() - 0.5);

export async function loadLamp(script: string): Promise<Lamp> {
  const [picture, gain] = await Promise.all([
    loadPicture("assets/lamp.webp", script),
    loadPicture("assets/lamp-gain.webp", script),
  ]);
  const { width, height } = picture;
  const shares = Array.from({ length: 256 }, (_, code) =>
    srgbToLight(code / 255),
  );
  const factors = Array.from(
    { length: 256 },
    (_, code) => 2 ** ((MOST_STOPS * code) / 255),
  );
  const codes = Uint16Array.from({ length: 3 * width * height }, (_, index) => {
    const from = 4 * Math.floor(index / 3);
    const share = shares[picture.data[from + (index % 3)] ?? 0] ?? 0;
    const factor = factors[gain.data[from] ?? 0] ?? 1;
    const nits = WHITE * ((share + OFFSET) * factor - OFFSET);
    return Math.round((CODES - 1) * nitsToPq(nits));
  });
  return { width, height, codes };
}

/** The scene with half the width and height. */
export function halve({ width, height, codes }: Lamp): Lamp {
  const [columns, rows] = [Math.floor(width / 2), Math.floor(height / 2)];
  const small = Uint16Array.from({ length: 3 * columns * rows }, (_, index) => {
    const pixel = Math.floor(index / 3);
    const [x, y] = [2 * (pixel % columns), 2 * Math.floor(pixel / columns)];
    const at = 3 * (y * width + x) + (index % 3);
    const below = at + 3 * width;
    return (
      ((codes[at] ?? 0) +
        (codes[at + 3] ?? 0) +
        (codes[below] ?? 0) +
        (codes[below + 3] ?? 0)) /
      4
    );
  });
  return { width: columns, height: rows, codes: small };
}

/** How bright each pixel is, in nits. */
export function luminances({ width, height, codes }: Lamp): Float32Array {
  const nits = (index: number): number =>
    pqToNits((codes[index] ?? 0) / (CODES - 1));
  return Float32Array.from(
    { length: width * height },
    (_, i) => toYcc([nits(3 * i), nits(3 * i + 1), nits(3 * i + 2)], BT709)[0],
  );
}

/** Draws the scene. `share` turns nits into a part of the screen's white, from 0 to 1. */
export function draw(
  canvas: HTMLCanvasElement,
  { width, height, codes }: Lamp,
  share: (nits: number) => number,
): void {
  const levels = Float32Array.from(
    { length: CODES },
    (_, code) =>
      255 * lightToSrgb(clamp01(share(pqToNits(code / (CODES - 1))))),
  );
  const image = new ImageData(width, height);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const noise = NOISE[pixel % NOISE.length] ?? 0;
    for (let channel = 0; channel < 3; channel++) {
      image.data[4 * pixel + channel] =
        (levels[codes[3 * pixel + channel] ?? 0] ?? 0) + noise;
    }
    image.data[4 * pixel + 3] = 255;
  }
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.putImageData(image, 0, 0);
}
