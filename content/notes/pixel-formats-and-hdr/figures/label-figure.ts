// "Read a picture with the wrong label": what each common mistake does to half of a picture.

import { byId, choice } from "../../../lib/dom";
import { paint } from "../../../lib/picture";
import {
  BT601,
  BT709,
  clamp01,
  from2020,
  fromYcc,
  lightToSrgb,
  mapTriple,
  nitsToPq,
  pqToNits,
  srgbToLight,
  to2020,
  toYcc,
  type Triple,
} from "../../../lib/color";
import { WHITE } from "../../../lib/tone";

interface Mistake {
  /** What the viewer sees for an sRGB color, both 0 to 1. */
  readonly see: (color: Triple) => Triple;
  readonly note: string;
}

const encode = (light: Triple): Triple =>
  mapTriple(light, (value) => lightToSrgb(clamp01(value)));
const decode = (color: Triple): Triple => mapTriple(color, srgbToLight);

const MISTAKES = {
  washed: {
    see: (color) => {
      const [y, cb, cr] = toYcc(color, BT709);
      return fromYcc(
        [(16 + 219 * y) / 255, (224 / 255) * cb, (224 / 255) * cr],
        BT709,
      );
    },
    note: "Limited range read as full: black turns dark gray, white turns light gray, and everything looks washed out.",
  },
  crushed: {
    see: (color) => {
      const [y, cb, cr] = toYcc(color, BT709);
      return fromYcc(
        [(255 * y - 16) / 219, (255 / 224) * cb, (255 / 224) * cr],
        BT709,
      );
    },
    note: "Full range read as limited: the darkest shadows drop to black and the brightest clouds to white.",
  },
  matrix: {
    see: (color) => fromYcc(toYcc(color, BT709), BT601),
    note: "A BT.709 video decoded with the BT.601 matrix: grays are right, but greens and reds shift a little. Even with the right colors beside it, that is easy to miss.",
  },
  dull: {
    see: (color) => encode(to2020(decode(color))),
    note: "BT.2020 numbers taken for BT.709: every color looks paler.",
  },
  garish: {
    see: (color) => encode(from2020(decode(color))),
    note: "BT.709 numbers taken for BT.2020: every color looks too strong.",
  },
  gray: {
    see: (color) =>
      mapTriple(to2020(decode(color)), (light) => nitsToPq(WHITE * light)),
    note: "HDR video (PQ and BT.2020) in a player that knows only SDR: flat, gray and pale.",
  },
  glaring: {
    see: (color) =>
      encode(from2020(mapTriple(color, (v) => pqToNits(v) / WHITE))),
    note: "SDR video marked as HDR (PQ and BT.2020): the shadows sink, and everything bright glares or clips.",
  },
} satisfies Record<string, Mistake>;
type Name = keyof typeof MISTAKES;

export function setUpLabelFigure(picture: ImageData): void {
  const canvas = byId("label-picture", HTMLCanvasElement);
  const summary = byId("label-summary", HTMLElement);
  const { width, height, data } = picture;

  function show(name: Name): void {
    const { see, note } = MISTAKES[name];
    paint(canvas, width, height, (index) => {
      const color: Triple = [
        (data[4 * index] ?? 0) / 255,
        (data[4 * index + 1] ?? 0) / 255,
        (data[4 * index + 2] ?? 0) / 255,
      ];
      const isRight = index % width < width / 2;
      return mapTriple(isRight ? color : see(color), (value) =>
        Math.round(255 * clamp01(value)),
      );
    });
    summary.textContent = note;
  }

  choice<Name>(
    {
      washed: byId("label-washed", HTMLButtonElement),
      crushed: byId("label-crushed", HTMLButtonElement),
      matrix: byId("label-matrix", HTMLButtonElement),
      dull: byId("label-dull", HTMLButtonElement),
      garish: byId("label-garish", HTMLButtonElement),
      gray: byId("label-gray", HTMLButtonElement),
      glaring: byId("label-glaring", HTMLButtonElement),
    },
    show,
  );
  show("gray");
}
