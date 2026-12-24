// Tone curves: light in nits to light on a screen whose white shows paper white.

import { nitsToPq, pqToNits } from "./color";

/** Paper white in HDR video (BT.2408), in nits. */
export const WHITE = 203;

/** Light in nits to a share of the screen's white, 0 to 1. */
export type Curve = (nits: number) => number;

/** Hable's curve for film-like contrast, with the constants he published. */
const film = (v: number): number =>
  (v * (0.15 * v + 0.05) + 0.004) / (v * (0.15 * v + 0.5) + 0.06) - 0.02 / 0.3;

/** Each curve brings a peak down to the screen's white, and cuts off what is above it. */
export const CURVES = {
  scale:
    (peak: number): Curve =>
    (nits) =>
      Math.min(1, nits / peak),

  reinhard: (peak: number): Curve => {
    const top = peak / WHITE;
    return (nits) => {
      const v = nits / WHITE;
      return Math.min(1, (v * (1 + v / top ** 2)) / (1 + v));
    };
  },

  hable: (peak: number): Curve => {
    const top = film(peak / WHITE);
    return (nits) => Math.min(1, film(nits / WHITE) / top);
  },

  /**
   * BT.2390: untouched up to a knee, then a smooth bend. It works on PQ signals. The
   * brightest the screen can go is paper white, unless another limit is given.
   */
  bt2390: (peak: number, limit = WHITE): Curve => {
    const source = nitsToPq(peak);
    const top = nitsToPq(limit) / source;
    const knee = 1.5 * top - 0.5;
    return (nits) => {
      const signal = Math.min(1, nitsToPq(nits) / source);
      if (signal <= knee) return Math.min(1, nits / limit);
      const t = (signal - knee) / (1 - knee);
      const bent =
        (2 * t ** 3 - 3 * t ** 2 + 1) * knee +
        (t ** 3 - 2 * t ** 2 + t) * (1 - knee) +
        (3 * t ** 2 - 2 * t ** 3) * top;
      return pqToNits(bent * source) / limit;
    };
  },
};
