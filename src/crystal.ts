/** The show piece: an irregular standing crystal, measured from the reference photo. */

import { build_solid, place_plane } from "./solid.ts";
import type { Plane, Solid } from "./solid.ts";
import { make_vector, scale, turn_vector } from "./vector.ts";
import type { Vector } from "./vector.ts";

/** One facet: the way it faces, and one point on it. Sizes are parts of the crystal height. */
type Setting = { facing: Vector; point: Vector };

const HEART = make_vector(-0.01, -0.11, 0.27);
const HIP = make_vector(-0.1, 0.217, 0.17);
const RIB = make_vector(0.228, -0.028, 0.213);
const TIP = make_vector(-0.08, -0.5, -0.08);

const SETTINGS: Setting[] = [
  // front
  { facing: make_vector(0.25, -0.05, 0.97), point: HEART },
  { facing: make_vector(-0.45, -0.55, 0.7), point: HEART },
  { facing: make_vector(-0.8, -0.1, 0.59), point: HEART },
  { facing: make_vector(-0.55, 0.1, 0.83), point: HEART },
  { facing: make_vector(-0.72, 0.42, 0.55), point: HIP },
  { facing: make_vector(0.7, -0.5, 0.51), point: RIB },
  { facing: make_vector(0.93, 0.08, 0.36), point: RIB },
  { facing: make_vector(0.35, 0.5, 0.79), point: make_vector(0.08, 0.46, 0.25) },
  // back
  { facing: make_vector(-0.4, -0.35, -0.85), point: make_vector(0, 0, -0.318) },
  { facing: make_vector(0.55, -0.15, -0.82), point: make_vector(0, 0, -0.32) },
  { facing: make_vector(-0.85, 0.2, -0.48), point: make_vector(-0.307, 0.09, -0.1) },
  { facing: make_vector(0.15, 0.4, -0.9), point: make_vector(0, 0, -0.366) },
  { facing: make_vector(0.8, 0.3, -0.52), point: make_vector(0.25, 0.44, 0) },
  { facing: make_vector(0.1, -0.7, -0.7), point: make_vector(0, -0.35, -0.22) },
  // foot: small facets that put rays of light on the plinth
  { facing: make_vector(-0.71, 0.01, 0.71), point: make_vector(-0.118, 0.43, 0.148) },
  { facing: make_vector(-0.51, 0.29, -0.81), point: make_vector(-0.103, 0.445, -0.209) },
  { facing: make_vector(-0.89, 0.07, -0.45), point: make_vector(-0.253, 0.278, -0.142) },
  { facing: make_vector(0.75, 0.57, -0.33), point: make_vector(0.301, 0.264, -0.119) },
  { facing: make_vector(-0.89, 0.15, -0.43), point: make_vector(-0.212, 0.486, -0.119) },
  { facing: make_vector(-0.2, 0.53, -0.82), point: make_vector(-0.043, 0.264, -0.3) },
  { facing: make_vector(0.86, 0.23, -0.45), point: make_vector(0.217, 0.425, -0.097) },
  // tip and base
  { facing: make_vector(0.15, -0.97, 0.2), point: TIP },
  { facing: make_vector(0, 1, 0), point: make_vector(0, 0.5, 0) },
];

/** `turn` rotates the crystal on its stand, in degrees. */
export function cut_crystal(height: number, turn: number): Solid {
  return build_solid(SETTINGS.map((setting) => _set_plane(setting, height, turn)));
}

function _set_plane(setting: Setting, height: number, turn: number): Plane {
  const point = turn_vector(scale(setting.point, height), turn);
  return place_plane(point, turn_vector(setting.facing, turn));
}
