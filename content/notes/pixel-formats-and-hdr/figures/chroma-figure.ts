// "Throw color away": flowers and colored text with their color channels at lower resolution.

import { byId, choice, text } from "../../../lib/dom";
import { context2d, paint } from "../../../lib/picture";
import { BT709, clamp01, fromYcc, mapTriple, toYcc } from "../../../lib/color";

/** Pixels that share one color sample, across and down. */
const SAMPLINGS = {
  "444": { across: 1, down: 1, name: "4:4:4" },
  "422": { across: 2, down: 1, name: "4:2:2" },
  "420": { across: 2, down: 2, name: "4:2:0" },
  "64": { across: 8, down: 8, name: "One color per 8×8 pixels" },
};
type Sampling = keyof typeof SAMPLINGS;
type View = "picture" | "luma" | "color";

const VIEW_NOTES: Readonly<Record<View, string>> = {
  picture: "",
  luma: " The brightness is the same for every choice.",
  color:
    " Every pixel is drawn equally bright here, so that only its color is left.",
};

const WORDS = [
  { words: "Red on blue", color: "#ff3c28", font: "bold 17px" },
  { words: "small magenta text", color: "#ff00ff", font: "13px" },
  { words: "Light blue", color: "#50a0ff", font: "bold 17px" },
  { words: "small green text", color: "#00dc5a", font: "13px" },
];

function drawText(width: number, height: number): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = context2d(canvas);
  context.fillStyle = "#14185a";
  context.fillRect(0, 0, width, height);
  for (const [line, { words, color, font }] of WORDS.entries()) {
    context.fillStyle = color;
    context.font = `${font} sans-serif`;
    context.fillText(words, 10, 26 + 25 * line);
  }
  return context.getImageData(0, 0, width, height);
}

/** Averages a channel over blocks, then spreads it out again with straight lines in between. */
function thin(
  channel: Float32Array,
  width: number,
  across: number,
  down: number,
): Float32Array {
  const columns = width / across;
  const rows = channel.length / width / down;
  const small = new Float32Array(columns * rows);
  channel.forEach((value, index) => {
    const column = Math.floor((index % width) / across);
    const row = Math.floor(index / width / down);
    const at = row * columns + column;
    small[at] = (small[at] ?? 0) + value / (across * down);
  });
  const sample = (column: number, row: number): number =>
    small[
      Math.min(rows - 1, Math.max(0, row)) * columns +
        Math.min(columns - 1, Math.max(0, column))
    ] ?? 0;
  return channel.map((_, index) => {
    const x = ((index % width) + 0.5) / across - 0.5;
    const y = (Math.floor(index / width) + 0.5) / down - 0.5;
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [right, bottom] = [x - left, y - top];
    return (
      (1 - bottom) *
        ((1 - right) * sample(left, top) + right * sample(left + 1, top)) +
      bottom *
        ((1 - right) * sample(left, top + 1) +
          right * sample(left + 1, top + 1))
    );
  });
}

export function setUpChromaFigure(flowers: ImageData): void {
  const summary = byId("chroma-summary", HTMLElement);
  const { width, height } = flowers;
  const pictures = [
    { canvas: byId("chroma-flowers", HTMLCanvasElement), image: flowers },
    {
      canvas: byId("chroma-text", HTMLCanvasElement),
      image: drawText(width, height),
    },
  ].map(({ canvas, image }) => {
    const channels = [0, 1, 2].map(() => new Float32Array(width * height));
    for (let i = 0; i < width * height; i++) {
      toYcc(pixel(image, i), BT709).forEach((value, channel) => {
        channels[channel]?.fill(value, i, i + 1);
      });
    }
    return { canvas, image, channels };
  });
  let sampling: Sampling = "420";
  let view: View = "picture";

  function render(): void {
    const { across, down, name } = SAMPLINGS[sampling];
    const errors = pictures.map(({ canvas, image, channels }) => {
      const [luma = new Float32Array(0), ...colors] = channels;
      const [cb, cr] = colors.map((channel) =>
        thin(channel, width, across, down),
      );
      let error = 0;
      paint(canvas, width, height, (index) => {
        const y = luma[index] ?? 0;
        const [u, v] = [cb?.[index] ?? 0, cr?.[index] ?? 0];
        const color = mapTriple(
          fromYcc(
            view === "luma" ? [y, 0, 0] : [view === "color" ? 0.5 : y, u, v],
            BT709,
          ),
          (value) => Math.round(255 * clamp01(value)),
        );
        const right = mapTriple(fromYcc([y, u, v], BT709), clamp01);
        pixel(image, index).forEach((value, channel) => {
          error += Math.abs(value - (right[channel] ?? 0));
        });
        return color;
      });
      return ((255 * error) / (3 * width * height)).toFixed(1);
    });
    const values = 1 + 2 / (across * down);
    summary.textContent =
      text`${name}: ${values.toLocaleString("en", { maximumFractionDigits: 2 })} values per pixel` +
      (sampling === "444"
        ? ", and nothing is lost."
        : text` instead of 3. The flowers are off by ${errors[0] ?? ""} levels of 255 on average, the text by ${errors[1] ?? ""}.`) +
      VIEW_NOTES[view];
  }

  choice<Sampling>(
    {
      "444": byId("chroma-444", HTMLButtonElement),
      "422": byId("chroma-422", HTMLButtonElement),
      "420": byId("chroma-420", HTMLButtonElement),
      "64": byId("chroma-64", HTMLButtonElement),
    },
    (value) => {
      sampling = value;
      render();
    },
  );
  choice<View>(
    {
      picture: byId("chroma-picture", HTMLButtonElement),
      luma: byId("chroma-luma", HTMLButtonElement),
      color: byId("chroma-color", HTMLButtonElement),
    },
    (value) => {
      view = value;
      render();
    },
  );
  render();
}

const pixel = (
  { data }: ImageData,
  index: number,
): [number, number, number] => [
  (data[4 * index] ?? 0) / 255,
  (data[4 * index + 1] ?? 0) / 255,
  (data[4 * index + 2] ?? 0) / 255,
];
