// Pictures as pixels: loading them, and drawing one channel or a difference.

import { createPlane, type Plane } from "./plane";

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser can't draw on a canvas");
  return context;
}

/** The picture's pixels. The address is relative to the script that asks. */
export async function loadPicture(
  file: string,
  script: string,
): Promise<ImageData> {
  const response = await fetch(new URL(file, script));
  if (!response.ok) throw new Error(`${file} is missing`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = context2d(canvas);
  context.drawImage(bitmap, 0, 0);
  return context.getImageData(0, 0, bitmap.width, bitmap.height);
}

/** BT.709 luma, full range. */
export function lumaOf(image: ImageData): Plane {
  const plane = createPlane(image.width, image.height);
  for (let i = 0; i < plane.data.length; i++) {
    plane.data[i] =
      0.2126 * (image.data[4 * i] ?? 0) +
      0.7152 * (image.data[4 * i + 1] ?? 0) +
      0.0722 * (image.data[4 * i + 2] ?? 0);
  }
  return plane;
}

/** Draws an image made pixel by pixel; `color` gives each pixel's red, green and blue. */
export function paint(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  color: (index: number) => readonly [number, number, number],
): void {
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const [red, green, blue] = color(i);
    image.data[4 * i] = red;
    image.data[4 * i + 1] = green;
    image.data[4 * i + 2] = blue;
    image.data[4 * i + 3] = 255;
  }
  canvas.width = width;
  canvas.height = height;
  context2d(canvas).putImageData(image, 0, 0);
}

export function paintGray(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  gray: (index: number) => number,
): void {
  paint(canvas, width, height, (index) => {
    const value = gray(index);
    return [value, value, value];
  });
}
