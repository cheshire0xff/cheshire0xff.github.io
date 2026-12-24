import { paint } from "../../../lib/picture";
import type { Plane } from "../../../lib/plane";

/** Draws a picture whose luma was coded. The figures leave color alone, so each pixel's red,
 *  green and blue move by what its luma lost or gained. */
export function paintDecoded(
  canvas: HTMLCanvasElement,
  picture: ImageData,
  luma: Plane,
  decoded: Plane,
): void {
  paint(canvas, luma.width, luma.height, (index) => {
    const change = (decoded.data[index] ?? 0) - (luma.data[index] ?? 0);
    return [
      (picture.data[4 * index] ?? 0) + change,
      (picture.data[4 * index + 1] ?? 0) + change,
      (picture.data[4 * index + 2] ?? 0) + change,
    ];
  });
}
