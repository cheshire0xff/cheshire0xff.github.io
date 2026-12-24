// "Smooth the block edges": part of the picture as it is rebuilt, without and with the filter.

import { Background, byId, text } from "../../../lib/dom";
import { context2d, lumaOf } from "../../../lib/picture";
import { deblock } from "./deblock";
import { paintDecoded } from "./decoded";
import { ALL_SIZES, Encoder } from "./encoder";
import { ALL_MODES } from "./intra";

/** Part of a picture, as a picture of its own. */
function crop(
  picture: ImageData,
  x: number,
  y: number,
  width: number,
  height: number,
): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = context2d(canvas);
  context.putImageData(picture, 0, 0);
  return context.getImageData(x, y, width, height);
}

export function setUpDeblockFigure(picture: ImageData): void {
  const quantizer = byId("deblock-qp", HTMLInputElement);
  const quantizerValue = byId("deblock-qp-value", HTMLOutputElement);
  const before = byId("deblock-before", HTMLCanvasElement);
  const after = byId("deblock-after", HTMLCanvasElement);
  const summary = byId("deblock-summary", HTMLElement);
  // Mist, where block edges show, and the outline of a mountain, which should stay sharp.
  const part = crop(picture, 256, 32, 128, 96);
  const luma = lumaOf(part);
  const background = new Background();

  function* code(): Generator<undefined, void> {
    const qp = Number(quantizer.value);
    const encoder = new Encoder(luma, {
      qp,
      sizes: ALL_SIZES,
      modes: ALL_MODES,
    });
    yield* encoder.run();
    const { decoded, blocks } = encoder;
    const filtered = deblock(decoded, blocks, qp);
    paintDecoded(before, part, luma, decoded);
    paintDecoded(after, part, luma, filtered);
    const changes = Array.from(filtered.data, (value, index) =>
      Math.abs(value - (decoded.data[index] ?? 0)),
    ).filter((change) => change > 0);
    const share = (100 * changes.length) / luma.data.length;
    const average =
      changes.reduce((sum, change) => sum + change, 0) / changes.length;
    summary.textContent = text`The filter changed ${share.toFixed(0)}% of these pixels, by ${average.toFixed(1)} on average, on a brightness scale from 0 to 255.`;
  }

  function start(): void {
    quantizerValue.value = quantizer.value;
    background.start(code());
  }

  quantizer.addEventListener("input", start);
  start();
}
