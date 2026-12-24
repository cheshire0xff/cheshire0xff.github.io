// The DCT and the quantizer.

const bases = new Map<number, Float64Array>();

/** The orthonormal DCT-II matrix: row k holds the k-th cosine, sampled at `size` points. */
function basis(size: number): Float64Array {
  const known = bases.get(size);
  if (known) return known;
  const matrix = new Float64Array(size * size);
  for (let k = 0; k < size; k++) {
    const scale = Math.sqrt((k === 0 ? 1 : 2) / size);
    for (let n = 0; n < size; n++) {
      matrix[k * size + n] =
        scale * Math.cos((Math.PI * (2 * n + 1) * k) / (2 * size));
    }
  }
  bases.set(size, matrix);
  return matrix;
}

/** Residual to coefficients: how much of each cosine pattern the block contains. */
export function forwardDct(residual: Float64Array, size: number): Float64Array {
  const matrix = basis(size);
  const rows = new Float64Array(size * size);
  const result = new Float64Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let u = 0; u < size; u++) {
      let sum = 0;
      for (let x = 0; x < size; x++) {
        sum += (matrix[u * size + x] ?? 0) * (residual[y * size + x] ?? 0);
      }
      rows[y * size + u] = sum;
    }
  }
  for (let v = 0; v < size; v++) {
    for (let y = 0; y < size; y++) {
      const weight = matrix[v * size + y] ?? 0;
      for (let u = 0; u < size; u++) {
        result[v * size + u] =
          (result[v * size + u] ?? 0) + weight * (rows[y * size + u] ?? 0);
      }
    }
  }
  return result;
}

/** Coefficients back to a residual: the weighted sum of the patterns. */
export function inverseDct(
  coefficients: Float64Array,
  size: number,
): Float64Array {
  const matrix = basis(size);
  const columns = new Float64Array(size * size);
  const result = new Float64Array(size * size);
  let lastColumn = 0;
  for (let v = 0; v < size; v++) {
    for (let u = 0; u < size; u++) {
      const coefficient = coefficients[v * size + u] ?? 0;
      if (coefficient === 0) continue;
      lastColumn = Math.max(lastColumn, u);
      for (let y = 0; y < size; y++) {
        columns[y * size + u] =
          (columns[y * size + u] ?? 0) +
          coefficient * (matrix[v * size + y] ?? 0);
      }
    }
  }
  for (let y = 0; y < size; y++) {
    for (let u = 0; u <= lastColumn; u++) {
      const weight = columns[y * size + u] ?? 0;
      for (let x = 0; x < size; x++) {
        result[y * size + x] =
          (result[y * size + x] ?? 0) + weight * (matrix[u * size + x] ?? 0);
      }
    }
  }
  return result;
}

/** H.264's and HEVC's scale: the step is 1 at QP 4 and doubles every 6. */
export const quantizerStep = (qp: number): number => 2 ** ((qp - 4) / 6);

/** Rounds up only from two thirds of a step, which spends fewer bits than plain rounding. */
export function quantize(coefficients: Float64Array, step: number): Int32Array {
  return Int32Array.from(
    coefficients,
    (value) => Math.sign(value) * Math.floor(Math.abs(value) / step + 1 / 3),
  );
}

export const dequantize = (levels: Int32Array, step: number): Float64Array =>
  Float64Array.from(levels, (level) => level * step);
