// The color math of the posts: matrices from BT.601, BT.709 and BT.2020, transfer functions
// from CSS Color 4 (sRGB) and BT.2100 (PQ and HLG).

export type Triple = readonly [number, number, number];

/** How much red and blue add to brightness; green gives the rest. */
export interface Weights {
  readonly red: number;
  readonly blue: number;
}

export const BT601: Weights = { red: 0.299, blue: 0.114 };
export const BT709: Weights = { red: 0.2126, blue: 0.0722 };

/** Encoded RGB (0 to 1) as brightness (0 to 1) and two color differences (-0.5 to 0.5). */
export function toYcc([r, g, b]: Triple, { red, blue }: Weights): Triple {
  const y = red * r + (1 - red - blue) * g + blue * b;
  return [y, (b - y) / (2 * (1 - blue)), (r - y) / (2 * (1 - red))];
}

export function fromYcc([y, cb, cr]: Triple, { red, blue }: Weights): Triple {
  const r = y + 2 * (1 - red) * cr;
  const b = y + 2 * (1 - blue) * cb;
  return [r, (y - red * r - blue * b) / (1 - red - blue), b];
}

export const mapTriple = (
  [a, b, c]: Triple,
  change: (value: number) => number,
): Triple => [change(a), change(b), change(c)];

export const clamp01 = (value: number): number =>
  Math.min(1, Math.max(0, value));

/** sRGB signal to light, both 0 to 1. */
export const srgbToLight = (signal: number): number =>
  signal <= 0.04045 ? signal / 12.92 : ((signal + 0.055) / 1.055) ** 2.4;

export const lightToSrgb = (light: number): number =>
  light <= 0.0031308 ? 12.92 * light : 1.055 * light ** (1 / 2.4) - 0.055;

const M1 = 0.1593017578125;
const M2 = 78.84375;
const C1 = 0.8359375;
const C2 = 18.8515625;
const C3 = 18.6875;

export function pqToNits(signal: number): number {
  const power = signal ** (1 / M2);
  return 10000 * (Math.max(power - C1, 0) / (C2 - C3 * power)) ** (1 / M1);
}

export function nitsToPq(nits: number): number {
  const power = (nits / 10000) ** M1;
  return ((C1 + C2 * power) / (1 + C3 * power)) ** M2;
}

const A = 0.17883277;
const B = 0.28466892;
const C = 0.55991073;

/** What a gray HLG signal shows on a display with this peak, in nits. */
export function hlgToNits(signal: number, peak: number): number {
  const scene =
    signal <= 0.5 ? signal ** 2 / 3 : (Math.exp((signal - C) / A) + B) / 12;
  return peak * scene ** hlgGamma(peak);
}

export function nitsToHlg(nits: number, peak: number): number {
  const scene = (nits / peak) ** (1 / hlgGamma(peak));
  return scene <= 1 / 12
    ? Math.sqrt(3 * scene)
    : A * Math.log(12 * scene - B) + C;
}

const hlgGamma = (peak: number): number => 1.2 + 0.42 * Math.log10(peak / 1000);

type Matrix = readonly [Triple, Triple, Triple];

const apply = ([r, g, b]: Triple, [first, second, third]: Matrix): Triple => {
  const row = ([x, y, z]: Triple): number => x * r + y * g + z * b;
  return [row(first), row(second), row(third)];
};

/** Light in BT.709 primaries, written with BT.2020 ones. */
export const to2020 = (light: Triple): Triple =>
  apply(light, [
    [0.627404, 0.329283, 0.043313],
    [0.069097, 0.91954, 0.011362],
    [0.016391, 0.088013, 0.895595],
  ]);

export const from2020 = (light: Triple): Triple =>
  apply(light, [
    [1.660491, -0.587641, -0.07285],
    [-0.12455, 1.1329, -0.008349],
    [-0.018151, -0.100579, 1.11873],
  ]);
