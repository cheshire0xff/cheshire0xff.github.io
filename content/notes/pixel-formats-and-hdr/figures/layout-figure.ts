// "Find a pixel's bytes": a 4×4 picture as it lies in memory in different pixel formats.

import {
  byId,
  choice,
  clamp,
  html,
  onArrowKey,
  position,
  svg,
  text,
} from "../../../lib/dom";
import { BT709, toYcc, type Triple } from "../../../lib/color";

type Channel = "Y" | "Cb" | "Cr" | "B" | "G" | "R" | "A";

/** The chart color that stands for each channel, from the site's stylesheet. */
const KEYS: Readonly<Record<Channel, number>> = {
  Y: 0,
  Cb: 2,
  Cr: 3,
  B: 2,
  G: 1,
  R: 3,
  A: 0,
};

interface Plane {
  readonly name: string;
  readonly channels: readonly Channel[];
  /** How many pixels share a sample, across and down. */
  readonly shrink: number;
}

interface Format {
  readonly bits: 8 | 10;
  /** Unused low bits below each sample. */
  readonly shift: number;
  readonly planes: readonly Plane[];
}

const LUMA: Plane = { name: "Y", channels: ["Y"], shrink: 1 };
const PAIRS: Plane = {
  name: "Cb and Cr together",
  channels: ["Cb", "Cr"],
  shrink: 2,
};
const plane = (channel: Channel, shrink: number): Plane => ({
  name: channel,
  channels: [channel],
  shrink,
});
const QUARTERS = [LUMA, plane("Cb", 2), plane("Cr", 2)];

const FORMATS = {
  nv12: { bits: 8, shift: 0, planes: [LUMA, PAIRS] },
  p010: { bits: 10, shift: 6, planes: [LUMA, PAIRS] },
  yuv420p: { bits: 8, shift: 0, planes: QUARTERS },
  yuv420p10: { bits: 10, shift: 0, planes: QUARTERS },
  yuv444p: {
    bits: 8,
    shift: 0,
    planes: [LUMA, plane("Cb", 1), plane("Cr", 1)],
  },
  bgra: {
    bits: 8,
    shift: 0,
    planes: [{ name: "All in one", channels: ["B", "G", "R", "A"], shrink: 1 }],
  },
} satisfies Record<string, Format>;
type Name = keyof typeof FORMATS;

const SIDE = 4;
/** One color for each quarter of the picture, so that every shared color sample is exact. */
const COLORS: readonly Triple[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 1, 1],
];
const colorAt = (x: number, y: number): Triple =>
  COLORS[2 * Math.floor(y / 2) + Math.floor(x / 2)] ?? [0, 0, 0];

/** A sample as the format stores it, before the shift: limited-range BT.709, or plain RGB. */
function sampleAt(
  channel: Channel,
  x: number,
  y: number,
  bits: number,
): number {
  const color = colorAt(x, y);
  const scale = 2 ** (bits - 8);
  const [luma, cb, cr] = toYcc(color, BT709);
  switch (channel) {
    case "Y":
      return Math.round(scale * (16 + 219 * luma));
    case "Cb":
      return Math.round(scale * (128 + 224 * cb));
    case "Cr":
      return Math.round(scale * (128 + 224 * cr));
    case "R":
      return 255 * color[0];
    case "G":
      return 255 * color[1];
    case "B":
      return 255 * color[2];
    case "A":
      return 255;
  }
}

interface Sample {
  readonly channel: Channel;
  /** The first pixel that uses it, and how many it covers across and down. */
  readonly x: number;
  readonly y: number;
  readonly shrink: number;
  readonly value: number;
  readonly offset: number;
  readonly bytes: readonly number[];
  readonly column: number;
  readonly line: number;
}

function layOut({ bits, shift, planes }: Format): {
  samples: Sample[];
  titles: { name: string; line: number }[];
  lines: number;
  size: number;
} {
  const samples: Sample[] = [];
  const titles: { name: string; line: number }[] = [];
  let offset = 0;
  let line = 0;
  for (const { name, channels, shrink } of planes) {
    titles.push({ name, line });
    line += 1;
    for (let y = 0; y < SIDE; y += shrink) {
      let column = 0;
      for (let x = 0; x < SIDE; x += shrink) {
        for (const channel of channels) {
          const value = sampleAt(channel, x, y, bits);
          const stored = value << shift;
          const bytes = bits === 8 ? [stored] : [stored & 255, stored >> 8];
          samples.push({
            channel,
            x,
            y,
            shrink,
            value,
            offset,
            bytes,
            column,
            line,
          });
          offset += bytes.length;
          column += bytes.length;
        }
      }
      line += 1;
    }
  }
  return { samples, titles, lines: line, size: offset };
}

/** In CSS pixels: the drawing keeps its size, and scrolls where it doesn't fit. */
const CELL = 30;
const TITLE = 18;

/** A square outline with a dark edge, so that it shows on every color. */
const outline = (className: string): SVGGElement =>
  svg(
    "g",
    {},
    svg("rect", { width: 1, height: 1, class: "picture-marker edge" }),
    svg("rect", { width: 1, height: 1, class: className }),
  );

export function setUpLayoutFigure(): void {
  const picture = byId("layout-picture", SVGSVGElement);
  const memory = byId("layout-bytes", SVGSVGElement);
  const summary = byId("layout-summary", HTMLElement);
  const legend = byId("layout-legend", HTMLElement);
  const marker = outline("picture-marker");
  const shared = outline("picture-marker from");
  const pixel = { x: 2, y: 2 };
  let format: Name = "nv12";

  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const [r, g, b] = colorAt(x, y);
      picture.append(
        svg("rect", {
          x: x + 0.03,
          y: y + 0.03,
          width: 0.94,
          height: 0.94,
          rx: 0.08,
          class: "picture-pixel",
          fill: text`rgb(${255 * r} ${255 * g} ${255 * b})`,
        }),
      );
    }
  }
  picture.append(shared, marker);

  function render(): void {
    const { samples, titles, lines, size } = layOut(FORMATS[format]);
    const { bits, shift } = FORMATS[format];
    const used = samples.filter(
      ({ x, y, shrink }) =>
        Math.floor(pixel.x / shrink) * shrink === x &&
        Math.floor(pixel.y / shrink) * shrink === y,
    );
    const width = Math.max(
      ...samples.map(({ column, bytes }) => CELL * (column + bytes.length)),
    );
    // A row of memory is a line; the name of each plane takes one too, but a lower one.
    const top = (line: number): number =>
      line * CELL -
      (CELL - TITLE) * titles.filter((title) => title.line < line).length;
    memory.setAttribute("width", String(Math.max(width, 5 * CELL)));
    memory.setAttribute("height", String(top(lines)));
    memory.replaceChildren(
      ...titles.map(({ name, line }) =>
        svg("text", { x: 1, y: top(line) + 13, class: "byte-title" }, name),
      ),
      ...samples.flatMap((sample) =>
        sample.bytes.map((byte, index) => {
          const x = (sample.column + index) * CELL;
          const y = top(sample.line);
          const cell = svg(
            "g",
            {
              class: text`byte byte-${KEYS[sample.channel]}${used.includes(sample) ? " is-used" : ""}`,
            },
            svg("rect", {
              x: x + 1,
              y: y + 1,
              width: CELL - 2,
              height: CELL - 2,
              rx: 4,
            }),
            svg(
              "text",
              { x: x + CELL / 2, y: y + CELL / 2 + 4 },
              byte.toString(16).toUpperCase().padStart(2, "0"),
            ),
          );
          cell.addEventListener("click", () => {
            select(sample.x, sample.y);
          });
          return cell;
        }),
      ),
    );

    const place = (mark: SVGGElement, shrink: number): void => {
      const [x, y] = [pixel.x, pixel.y].map((at) => at - (at % shrink));
      mark.setAttribute(
        "transform",
        text`translate(${x ?? 0} ${y ?? 0}) scale(${shrink})`,
      );
    };
    const largest = Math.max(...used.map(({ shrink }) => shrink));
    place(marker, 1);
    place(shared, largest);
    shared.setAttribute("visibility", largest > 1 ? "visible" : "hidden");

    legend.replaceChildren(
      ...used.map(({ channel }) =>
        html("span", { class: text`key-${KEYS[channel]}` }, channel),
      ),
    );
    const places = used.map(({ channel, offset, bytes, value }) => {
      const where =
        bytes.length === 1
          ? text`byte ${offset}`
          : text`bytes ${offset} and ${offset + 1}`;
      return text`${channel} = ${value} in ${where}`;
    });
    const reading =
      bits === 10
        ? shift > 0
          ? " Read each pair as a 16-bit number, low byte first, and divide by 64."
          : " Read each pair as a 16-bit number, low byte first."
        : "";
    summary.textContent =
      text`The marked pixel: ${places.join(", ")}.${reading}` +
      (largest > 1
        ? " Its Cb and Cr serve all four pixels of the dashed square."
        : "") +
      text` The whole picture takes ${size} bytes, ${size / SIDE ** 2} per pixel.`;
  }

  function select(x: number, y: number): void {
    pixel.x = clamp(x, 0, SIDE - 1);
    pixel.y = clamp(y, 0, SIDE - 1);
    render();
  }

  choice<Name>(
    {
      nv12: byId("layout-nv12", HTMLButtonElement),
      p010: byId("layout-p010", HTMLButtonElement),
      yuv420p: byId("layout-yuv420p", HTMLButtonElement),
      yuv420p10: byId("layout-yuv420p10", HTMLButtonElement),
      yuv444p: byId("layout-yuv444p", HTMLButtonElement),
      bgra: byId("layout-bgra", HTMLButtonElement),
    },
    (value) => {
      format = value;
      render();
    },
  );
  picture.addEventListener("click", (event) => {
    const { x, y } = position(event, picture, SIDE, SIDE);
    select(Math.floor(x), Math.floor(y));
  });
  onArrowKey(picture, (dx, dy) => {
    select(pixel.x + dx, pixel.y + dy);
  });
  render();
}
