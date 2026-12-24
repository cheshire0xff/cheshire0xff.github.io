// Small helpers for the scripts of interactive figures.

/** The element with this id; it must exist and be of the given type. */
export function byId<T extends Element>(
  id: string,
  type: abstract new () => T,
): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) {
    throw new Error(`#${id} is missing or is not a ${type.name}`);
  }
  return found;
}

/** A string with values in it: text`frame ${7} of ${12}`. */
export const text = (
  strings: TemplateStringsArray,
  ...values: (string | number)[]
): string => String.raw({ raw: strings }, ...values);

type Attributes = Readonly<Record<string, string | number>>;

export function html<K extends keyof HTMLElementTagNameMap>(
  name: K,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  element.append(...children);
  return element;
}

export function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  element.append(...children);
  return element;
}

/** Buttons of which one is pressed, such as the views of a picture. */
export function choice<T extends string>(
  buttons: Readonly<Record<T, HTMLButtonElement>>,
  onChoose: (value: T) => void,
): (value: T) => void {
  const entries = Object.entries(buttons) as [T, HTMLButtonElement][];
  const press = (value: T): void => {
    for (const [name, button] of entries) {
      button.setAttribute("aria-pressed", String(name === value));
    }
  };
  for (const [name, button] of entries) {
    button.addEventListener("click", () => {
      press(name);
      onChoose(name);
    });
  }
  return press;
}

/** A button that switches something on and off. */
export function toggle(
  button: HTMLButtonElement,
  onToggle: (isOn: boolean) => void,
): void {
  button.addEventListener("click", () => {
    const isOn = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(isOn));
    onToggle(isOn);
  });
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Arrow keys on a focused picture, as steps to the right and down. */
export function onArrowKey(
  element: SVGSVGElement,
  move: (right: number, down: number) => void,
): void {
  element.addEventListener("keydown", (event) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    move(...step);
  });
}

/** Calls back once, when the element first comes near the screen. */
export function whenNear(element: Element, callback: () => void): void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      callback();
    },
    { rootMargin: "400px" },
  );
  observer.observe(element);
}

/** Calls back whenever the page switches between its dark and light theme. */
export function onThemeChange(callback: () => void): void {
  new MutationObserver(callback).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
}

/** Runs long work a few milliseconds per frame. Starting new work drops the old. */
export class Background {
  private work: Iterator<undefined, void> | undefined;

  constructor(private readonly onProgress: () => void = () => undefined) {}

  start(work: Iterator<undefined, void>): void {
    const isIdle = this.work === undefined;
    this.work = work;
    if (isIdle) requestAnimationFrame(this.step);
  }

  private readonly step = (): void => {
    const deadline = performance.now() + 10;
    while (this.work && performance.now() < deadline) {
      if (this.work.next().done) this.work = undefined;
    }
    this.onProgress();
    if (this.work) requestAnimationFrame(this.step);
  };
}

/** Where a pointer is on an SVG or canvas, in units of its own coordinate system. */
export function position(
  event: PointerEvent | MouseEvent,
  element: Element,
  width: number,
  height: number,
): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * width,
    y: ((event.clientY - box.top) / box.height) * height,
  };
}

export const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
