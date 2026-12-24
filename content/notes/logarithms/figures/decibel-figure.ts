// "Hear the steps": a quiet tone and one a few decibels louder, drawn as waves and played.

import { byId, choice, svg, text } from "../../../lib/dom";
import { fit } from "../../../lib/plot";

/** What each step means, rounded as in the note's table. */
const STEPS = {
  1: {
    power: "1.26",
    amplitude: "1.12",
    heard: "That is about the smallest difference people notice.",
  },
  3: {
    power: "2",
    amplitude: "1.41",
    heard: "It sounds only about 1.2 times as loud.",
  },
  6: {
    power: "4",
    amplitude: "2",
    heard: "It sounds about 1.5 times as loud.",
  },
  10: {
    power: "10",
    amplitude: "3.16",
    heard: "It sounds about 2 times as loud.",
  },
  20: {
    power: "100",
    amplitude: "10",
    heard: "It sounds about 4 times as loud.",
  },
} as const;

type Decibels = `${keyof typeof STEPS}`;

const PITCH = 500;
/** The amplitude of the louder tone. 1 would be the loudest possible. */
const LOUD = 0.2;
/** When the tones begin, in seconds: quiet, loud, quiet, loud. */
const STARTS = [0, 0.7, 1.8, 2.5];
const LENGTH = 0.6;
/** Fading in and out keeps the tones from clicking. */
const FADE = 0.02;

const HEIGHT = 178;
const MIDDLE = 104;
const SWING = 58;

const factorOf = (decibels: Decibels): number => 10 ** (Number(decibels) / 20);

export function setUpDecibelFigure(): void {
  const root = byId("decibel-waves", SVGSVGElement);
  const summary = byId("decibel-summary", HTMLElement);
  const button = (id: string): HTMLButtonElement => byId(id, HTMLButtonElement);
  let chosen: Decibels = "10";
  let playing: "quiet" | "loud" | undefined;
  let width = 0;
  let context: AudioContext | undefined;
  let stop = (): void => undefined;

  function describe(): void {
    const { power, amplitude, heard } = STEPS[chosen];
    summary.textContent = text`${chosen} dB more is ${power} times the power and ${amplitude} times the amplitude. ${heard}`;
  }

  function draw(): void {
    if (width === 0) return;
    const half = width / 2;
    const quiet = SWING / factorOf(chosen);
    const wave = (left: number, swing: number, className: string) => {
      const [from, length] = [left + 14, half - 28];
      const points = Array.from({ length: 121 }, (_, index) => {
        const part = index / 120;
        const y = MIDDLE - swing * Math.sin(8 * Math.PI * part);
        return `${(from + part * length).toFixed(1)},${y.toFixed(1)}`;
      });
      return svg("polyline", {
        points: points.join(" "),
        class: `plot-line ${className}`,
      });
    };
    const label = (x: number, content: string, isPlaying: boolean) =>
      svg(
        "text",
        {
          x,
          y: 24,
          class: `plot-label${isPlaying ? " is-playing" : ""}`,
          "text-anchor": "middle",
        },
        content,
      );
    root.replaceChildren(
      ...[-quiet, quiet].map((offset) =>
        svg("line", {
          x1: 14,
          x2: width - 14,
          y1: MIDDLE + offset,
          y2: MIDDLE + offset,
          class: "plot-rule",
        }),
      ),
      wave(0, quiet, "series-1"),
      wave(half, SWING, "series-2"),
      label(half / 2, "Quiet tone", playing === "quiet"),
      label(1.5 * half, text`${chosen} dB louder`, playing === "loud"),
    );
  }

  function play(): void {
    stop();
    const audio = (context ??= new AudioContext());
    void audio.resume();
    const tone = new OscillatorNode(audio, { frequency: PITCH });
    const envelope = new GainNode(audio, { gain: 0 });
    const volume = new GainNode(audio);
    tone.connect(envelope).connect(volume).connect(audio.destination);
    const start = audio.currentTime + 0.05;
    const end = start + (STARTS.at(-1) ?? 0) + LENGTH;
    for (const [index, offset] of STARTS.entries()) {
      const level = index % 2 === 0 ? LOUD / factorOf(chosen) : LOUD;
      const at = start + offset;
      envelope.gain
        .setValueAtTime(0, at)
        .linearRampToValueAtTime(level, at + FADE)
        .setValueAtTime(level, at + LENGTH - FADE)
        .linearRampToValueAtTime(0, at + LENGTH);
    }
    tone.start(start);
    tone.stop(end);

    let isStopped = false;
    stop = () => {
      isStopped = true;
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.01);
      tone.stop(audio.currentTime + 0.1);
    };
    // The name of the tone that is playing lights up.
    const follow = (): void => {
      if (isStopped) return;
      const time = audio.currentTime - start;
      const index = STARTS.findIndex(
        (offset) => time >= offset && time < offset + LENGTH,
      );
      const now = index < 0 ? undefined : index % 2 === 0 ? "quiet" : "loud";
      if (now !== playing) {
        playing = now;
        draw();
      }
      if (audio.currentTime < end) requestAnimationFrame(follow);
      else stop = () => undefined;
    };
    follow();
  }

  choice(
    {
      1: button("decibel-1"),
      3: button("decibel-3"),
      6: button("decibel-6"),
      10: button("decibel-10"),
      20: button("decibel-20"),
    },
    (value: Decibels) => {
      chosen = value;
      playing = undefined;
      describe();
      draw();
      play();
    },
  );
  fit(root, HEIGHT, (next) => {
    width = next;
    draw();
  });
  describe();
}
