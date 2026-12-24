// "Seek in a GOP": which frames have to be decoded to show one.

import { byId, choice, clamp, position, svg, text } from "../../../lib/dom";
import { fit } from "../../../lib/plot";

type Kind = "I" | "P" | "B";

interface Coded {
  readonly frame: number;
  readonly bytes: number;
  readonly kind: Kind;
  readonly needs: readonly number[];
}

type Structure = "closed" | "open" | "pyramid" | "intra";

/** Frame numbers and packet sizes in decode order, as x264 wrote them for the test clip. */
const PACKETS: Record<Structure, readonly (readonly [number, number])[]> = {
  closed: [
    [0, 128271],
    [3, 8979],
    [1, 1132],
    [2, 1104],
    [6, 8988],
    [4, 1112],
    [5, 1078],
    [9, 9534],
    [7, 1044],
    [8, 1145],
    [11, 697],
    [10, 1163],
    [12, 177489],
    [15, 4761],
    [13, 880],
    [14, 904],
    [18, 3679],
    [16, 1084],
    [17, 1105],
    [21, 2800],
    [19, 1057],
    [20, 1033],
    [23, 810],
    [22, 1601],
    [24, 91671],
  ],
  open: [
    [0, 128271],
    [3, 8979],
    [1, 1132],
    [2, 1104],
    [6, 8988],
    [4, 1112],
    [5, 1078],
    [9, 9534],
    [7, 1044],
    [8, 1145],
    [12, 171048],
    [10, 1004],
    [11, 947],
    [15, 4930],
    [13, 917],
    [14, 962],
    [18, 3939],
    [16, 1080],
    [17, 939],
    [21, 2737],
    [19, 1126],
    [20, 1055],
    [24, 91398],
    [22, 1009],
    [23, 1100],
  ],
  pyramid: [
    [0, 130977],
    [4, 7968],
    [2, 1605],
    [1, 1103],
    [3, 1173],
    [8, 9154],
    [6, 1818],
    [5, 1318],
    [7, 1287],
    [12, 170261],
    [10, 1481],
    [9, 1125],
    [11, 896],
    [16, 4954],
    [14, 1359],
    [13, 881],
    [15, 1019],
    [20, 3820],
    [18, 1376],
    [17, 1082],
    [19, 1334],
    [24, 91316],
    [22, 1484],
    [21, 1338],
    [23, 841],
  ],
  intra: [
    [0, 218128],
    [1, 48642],
    [2, 48604],
    [3, 48403],
    [4, 48467],
    [5, 48306],
    [6, 48219],
    [7, 48222],
    [8, 48053],
    [9, 48471],
    [10, 48348],
    [11, 48189],
    [12, 47673],
    [13, 47493],
    [14, 47736],
    [15, 47627],
    [16, 47524],
    [17, 47468],
    [18, 47503],
    [19, 47796],
    [20, 47435],
    [21, 47373],
    [22, 47403],
    [23, 47277],
    [24, 47420],
  ],
};

const KEY_INTERVAL = 12;

/** Every frame's kind and references. Each was coded with one reference per direction. */
function frames(structure: Structure): Coded[] {
  const order = PACKETS[structure];
  const isKey = (frame: number): boolean =>
    structure === "intra" || frame % KEY_INTERVAL === 0;
  // A frame coded after one that is shown later has that one to look ahead to: a B-frame.
  return order.map(([frame, bytes], place) => {
    if (isKey(frame)) return { frame, bytes, kind: "I", needs: [] };
    const decoded = order.slice(0, place).map(([other]) => other);
    const usable = decoded.filter((other) => !isDisposable(structure, other));
    const before = Math.max(...usable.filter((other) => other < frame));
    const after = Math.min(...usable.filter((other) => other > frame));
    return Number.isFinite(after)
      ? { frame, bytes, kind: "B", needs: [before, after] }
      : { frame, bytes, kind: "P", needs: [before] };
  });
}

/** B-frames that no other frame refers to. */
function isDisposable(structure: Structure, frame: number): boolean {
  if (structure === "pyramid") return frame % 2 === 1;
  if (structure === "intra") return true;
  const place = frame % KEY_INTERVAL;
  return place % 3 !== 0 && !(structure === "closed" && place === 11);
}

export function setUpGopFigure(): void {
  const root = byId("gop-plot", SVGSVGElement);
  const slider = byId("gop-frame", HTMLInputElement);
  const sliderValue = byId("gop-frame-value", HTMLOutputElement);
  const summary = byId("gop-summary", HTMLElement);
  const order = byId("gop-order", HTMLElement);
  const total = byId("gop-total", HTMLElement);
  let structure: Structure = "closed";
  let width = 0;

  choice<Structure>(
    {
      closed: byId("gop-closed", HTMLButtonElement),
      open: byId("gop-open", HTMLButtonElement),
      pyramid: byId("gop-pyramid", HTMLButtonElement),
      intra: byId("gop-intra", HTMLButtonElement),
    },
    (value) => {
      structure = value;
      render();
    },
  );

  function render(): void {
    if (width === 0) return;
    const coded = frames(structure);
    const shown = Number(slider.value);
    const needed = new Set<number>();
    const need = (frame: number): void => {
      if (needed.has(frame)) return;
      needed.add(frame);
      coded.find((other) => other.frame === frame)?.needs.forEach(need);
    };
    need(shown);
    draw(coded, shown, needed);

    sliderValue.value = String(shown);
    const path = coded.filter(({ frame }) => needed.has(frame));
    const target = coded.find(({ frame }) => frame === shown);
    const kilobytes = path.reduce((sum, { bytes }) => sum + bytes, 0) / 1000;
    summary.textContent =
      target?.kind === "I"
        ? text`Frame ${shown} is an I-frame: it needs no other frame, only its own ${kilobytes.toFixed(0)} kB.`
        : text`Frame ${shown} is a ${target?.kind ?? ""}-frame of ${((target?.bytes ?? 0) / 1000).toFixed(1)} kB. To show it, a decoder needs ${needed.size} frames, ${kilobytes.toFixed(0)} kB in all.`;
    order.textContent = text`Decode ${path.map(({ frame }) => frame).join(" → ")}, then show ${shown}.`;
    const size = coded.reduce((sum, { bytes }) => sum + bytes, 0);
    const intra = coded
      .filter(({ kind }) => kind === "I")
      .reduce((sum, { bytes }) => sum + bytes, 0);
    total.textContent = text`All 25 frames take ${(size / 1000).toFixed(0)} kB; I-frames are ${((100 * intra) / size).toFixed(0)}% of that.`;
  }

  function draw(
    coded: readonly Coded[],
    shown: number,
    needed: ReadonlySet<number>,
  ): void {
    const slot = width / coded.length;
    const box = Math.min(24, slot - 2);
    const center = (frame: number): number => (frame + 0.5) * slot;
    const barsEnd = 120;
    const boxTop = barsEnd + 8;
    const arcsTop = boxTop + 24;
    const largest = Math.max(...coded.map(({ bytes }) => bytes));
    const isNarrow = slot < 18;
    root.replaceChildren(
      ...coded.flatMap(({ frame, bytes, kind, needs }, place) => {
        const state = needed.has(frame) ? "" : " is-idle";
        const barHeight = Math.max(2, (bytes / largest) * (barsEnd - 8));
        const x = center(frame);
        const arcs = needed.has(frame)
          ? needs.map((other) => {
              const from = center(other);
              const depth = 10 + Math.abs(x - from) * 0.28;
              return svg("path", {
                d: text`M${from} ${arcsTop + 2}C${from} ${arcsTop + depth} ${x} ${arcsTop + depth} ${x} ${arcsTop + 2}`,
                class: "gop-arc",
              });
            })
          : [];
        const label = (content: string, y: number, name: string): SVGElement =>
          svg("text", { x, y, "text-anchor": "middle", class: name }, content);
        return [
          ...arcs,
          svg(
            "g",
            { class: text`gop-frame kind-${kind}${state}` },
            svg("title", {}, text`Frame ${frame}: ${kind}, ${bytes} bytes`),
            svg("rect", {
              x: x - box / 2,
              y: barsEnd - barHeight,
              width: box,
              height: barHeight,
              rx: Math.min(4, barHeight / 2),
              class: "gop-bar",
            }),
            svg("rect", {
              x: x - box / 2,
              y: boxTop,
              width: box,
              height: 22,
              rx: 4,
              class: frame === shown ? "gop-box is-shown" : "gop-box",
            }),
            label(kind, boxTop + 16, "gop-kind"),
            ...(isNarrow && frame % 3 !== 0
              ? []
              : [
                  label(String(frame), 232, "plot-label"),
                  label(String(place), 268, "plot-label"),
                ]),
          ),
        ];
      }),
      svg("text", { x: 2, y: 216, class: "plot-label" }, "Shown as number"),
      svg(
        "text",
        { x: 2, y: 252, class: "plot-label" },
        "Stored and decoded as number",
      ),
    );
  }

  root.addEventListener("click", (event) => {
    const { x } = position(event, root, 25, 1);
    slider.value = String(clamp(Math.floor(x), 0, 24));
    render();
  });
  slider.addEventListener("input", render);
  fit(root, 276, (next) => {
    width = next;
    render();
  });
}
