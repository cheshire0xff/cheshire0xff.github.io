// A small scene with known brightness: a striped lamp among a few balls at night. Everything is
// in nits, with BT.709 primaries.

import type { Triple } from "../../../lib/color";

interface Ball {
  readonly center: Triple;
  readonly radius: number;
  readonly paint: Triple;
  readonly mirror: number;
}

const LAMP: Ball = {
  center: [0.1, 0.36, -0.3],
  radius: 0.36,
  paint: [1, 0.6, 0.26],
  mirror: 0,
};
/** The lamp's brightest stripe, in its red channel: the brightest value in the scene. */
export const PEAK = 4000;
/** The dimmest stripe, and about what they all average to. */
const DIM = 1100;
const AVERAGE = 2300;
const BALLS: readonly Ball[] = [
  {
    center: [-1.15, 0.5, 0.35],
    radius: 0.5,
    paint: [0.8, 0.8, 0.8],
    mirror: 0,
  },
  {
    center: [1.3, 0.5, 0.45],
    radius: 0.5,
    paint: [0.03, 0.12, 0.6],
    mirror: 0.05,
  },
  {
    center: [0.85, 0.2, -0.8],
    radius: 0.2,
    paint: [0.02, 0.02, 0.02],
    mirror: 0.8,
  },
];
const CAMERA: Triple = [0, 1.25, -3.6];
const SHADOW_RAYS = 8;

const along = (from: Triple, way: Triple, distance: number): Triple => [
  from[0] + distance * way[0],
  from[1] + distance * way[1],
  from[2] + distance * way[2],
];
const dot = (a: Triple, b: Triple): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Triple): Triple => {
  const scale = 1 / Math.sqrt(dot(v, v));
  return [v[0] * scale, v[1] * scale, v[2] * scale];
};

/** How far along a ray a ball is, or infinity. */
function reach(from: Triple, way: Triple, { center, radius }: Ball): number {
  const offset = along(from, center, -1);
  const b = dot(offset, way);
  const inside = b * b - dot(offset, offset) + radius * radius;
  if (inside < 0) return Infinity;
  const distance = -b - Math.sqrt(inside);
  return distance > 1e-3 ? distance : Infinity;
}

/** Light arriving at a point, as the brightness it would give to a perfectly white surface. */
function arriving(point: Triple, normal: Triple): Triple {
  const toLamp = along(LAMP.center, point, -1);
  const distance = Math.sqrt(dot(toLamp, toLamp));
  const way = unit(toLamp);
  const side = unit([way[2], 0, -way[0]]);
  const up: Triple = [
    way[1] * side[2],
    way[2] * side[0] - way[0] * side[2],
    -way[1] * side[0],
  ];
  let open = 0;
  for (let i = 0; i < SHADOW_RAYS; i++) {
    const angle = i * 2.4;
    const far = LAMP.radius * Math.sqrt((i + 0.5) / SHADOW_RAYS);
    const target = along(
      along(LAMP.center, side, far * Math.cos(angle)),
      up,
      far * Math.sin(angle),
    );
    const ray = unit(along(target, point, -1));
    if (BALLS.every((ball) => reach(point, ray, ball) > distance)) open++;
  }
  const lamp =
    AVERAGE *
    (LAMP.radius / distance) ** 2 *
    Math.max(0, dot(normal, way)) *
    (open / SHADOW_RAYS);
  const sky = 1.5 + normal[1];
  return [
    lamp * LAMP.paint[0] + 0.5 * sky,
    lamp * LAMP.paint[1] + 0.7 * sky,
    lamp * LAMP.paint[2] + 1.4 * sky,
  ];
}

function trace(from: Triple, way: Triple, bounces: number): Triple {
  let distance = way[1] < 0 ? -from[1] / way[1] : Infinity;
  let hit: Ball | undefined;
  for (const ball of [LAMP, ...BALLS]) {
    const next = reach(from, way, ball);
    if (next < distance) {
      distance = next;
      hit = ball;
    }
  }
  if (distance === Infinity) {
    const height = Math.max(0, way[1]);
    return [2 - 1.6 * height, 3 - 2 * height, 7 - 3 * height];
  }
  const point = along(from, way, distance);
  const normal: Triple = hit ? unit(along(point, hit.center, -1)) : [0, 1, 0];
  if (hit === LAMP) {
    const stripe = 0.5 + 0.5 * Math.cos(16 * Math.asin(normal[1]));
    const nits = DIM + (PEAK - DIM) * stripe;
    return [nits * LAMP.paint[0], nits * LAMP.paint[1], nits * LAMP.paint[2]];
  }
  const isDark =
    (Math.floor(point[0] / 0.6) + Math.floor(point[2] / 0.6)) % 2 === 0;
  // Far tiles fade into one gray, since they get smaller than a pixel.
  const contrast = Math.max(0, 1 - distance / 14);
  const tile = 0.4 + (isDark ? -0.28 : 0.3) * contrast;
  const paint = hit?.paint ?? [tile, tile, tile];
  const light = arriving(point, normal);
  const own: Triple = [
    paint[0] * light[0],
    paint[1] * light[1],
    paint[2] * light[2],
  ];
  if (!hit?.mirror || bounces === 0) return own;
  const facing = -dot(way, normal);
  const shine = hit.mirror + (1 - hit.mirror) * (1 - facing) ** 5;
  const seen = trace(point, unit(along(way, normal, 2 * facing)), bounces - 1);
  return [
    own[0] + shine * seen[0],
    own[1] + shine * seen[1],
    own[2] + shine * seen[2],
  ];
}

export interface Scene {
  readonly width: number;
  readonly height: number;
  /** Red, green and blue of each pixel, in nits. */
  readonly light: Float32Array;
}

/** Renders the scene row by row, so that a page can stay responsive. */
export function* render(scene: Scene): Generator<undefined, void> {
  const { width, height, light } = scene;
  const tilt = 0.3;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sum = [0, 0, 0];
      for (const [dx, dy] of [
        [0.25, 0.125],
        [0.75, 0.375],
        [0.25, 0.625],
        [0.75, 0.875],
      ] as const) {
        const u = (x + dx - width / 2) / height;
        const v = (height / 2 - y - dy) / height;
        const way = unit([
          u,
          v * Math.cos(tilt) - 1.9 * Math.sin(tilt),
          v * Math.sin(tilt) + 1.9 * Math.cos(tilt),
        ]);
        trace(CAMERA, way, 2).forEach((value, i) => {
          sum[i] = (sum[i] ?? 0) + value / 4;
        });
      }
      light.set(sum, 3 * (y * width + x));
    }
    yield;
  }
}
