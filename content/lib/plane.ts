// One channel of a picture, as the figures that take pictures apart use it.

/** 8-bit samples, row by row. */
export interface Plane {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export const createPlane = (width: number, height: number): Plane => ({
  width,
  height,
  data: new Uint8ClampedArray(width * height),
});

/** Peak signal-to-noise ratio in decibels, from a summed squared error over 8-bit samples. */
export const psnr = (squaredError: number, samples: number): number =>
  10 * Math.log10((255 * 255 * samples) / squaredError);

export function squaredError(a: Plane, b: Plane): number {
  let sum = 0;
  for (let i = 0; i < a.data.length; i++) {
    const difference = (a.data[i] ?? 0) - (b.data[i] ?? 0);
    sum += difference * difference;
  }
  return sum;
}
