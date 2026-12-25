/** The crystal on its plinth, with all of its light. Lengths are parts of the crystal height, as measured in the photo. */

import { trace_shards } from "./beams.ts";
import type { Limits, Shard } from "./beams.ts";
import { grow_box } from "./box.ts";
import type { Box } from "./box.ts";
import { dim_color } from "./colors.ts";
import type { Color, RoomColors } from "./colors.ts";
import { cut_crystal } from "./crystal.ts";
import { land_shard, WALL } from "./landing.ts";
import type { Receiver } from "./landing.ts";
import { build_mesh } from "./light_mesh.ts";
import type { LightMesh } from "./light_mesh.ts";
import type { Scene } from "./scene.ts";
import type { Solid } from "./solid.ts";
import { add, advance, make_vector } from "./vector.ts";
import type { Vector } from "./vector.ts";

/** In CSS px. */
export type Size = { width: number; height: number };

/** Everything is measured from the top left corner of the room, in CSS px. The wall is at z = 0. */
export type Stand = {
  /** The way that the light of the lamp goes. */
  sun: Vector;
  eye: Vector;
  /** Middle of the crystal. */
  center: Vector;
  /** Height of the crystal. */
  unit: number;
  /** Four floats for each facet of the crystal: normal x, y, z and offset. */
  planes: Float32Array;
  /** The part of the room that the crystal covers. */
  box: Box;
  /** The y of the plinth top. */
  shelf_level: number;
  /** Corners of the plinth faces, for the GPU. */
  corners: Float32Array;
  top_size: number;
  wall_light: LightMesh;
  top_light: LightMesh;
};

/** Refraction index of the glass. Window glass has 1.52. Lead crystal has 1.6 or more. */
export const GLASS_INDEX = 1.55;

const CRYSTAL_SHARE = 0.42;
const FOOT_LEVEL = 0.68;
const CRYSTAL_DEPTH = 0.9;
const LAMP_RANGE = 1.1;
const LIMITS: Limits = { max_path: 9, min_strength: 0.005 };
/** The outline of the crystal is a little soft. */
const BOX_MARGIN = 3;

const PLINTH = { x: 0.11, z: 1.03, half: 0.65, yaw: 38 };
const EYE = { x: -0.12, y: -1.59, z: 7 };
const UP = make_vector(0, -1, 0);
const RADIANS = Math.PI / 180;

export function plan_stand(size: Size, scene: Scene, colors: RoomColors): Stand {
  const unit = size.height * CRYSTAL_SHARE * scene.zoom;
  const foot = make_vector(size.width * scene.place, size.height * FOOT_LEVEL, unit * CRYSTAL_DEPTH);
  const center = advance(foot, UP, unit / 2);
  const eye = make_vector(foot.x + EYE.x * unit, foot.y + EYE.y * unit, EYE.z * unit);
  const sun = _aim_sun(scene.side, scene.height);
  const crystal = cut_crystal(unit, scene.turn);
  const top = _place_top(foot, unit);
  const top_size = 2 * PLINTH.half * unit;
  const shards = trace_shards(crystal, sun, { index: GLASS_INDEX, fire: scene.fire }, LIMITS);
  /** The plinth stops the light that goes down to it, so that light does not get to the wall. */
  const free_shards = shards.filter((shard) => !_is_stopped(shard, center, top, top_size));
  return {
    sun,
    eye,
    center,
    unit,
    planes: _pack_planes(crystal),
    box: _wrap_solid(crystal, center, eye),
    shelf_level: foot.y,
    corners: _build_plinth(top, top_size, eye, size.height, colors),
    top_size,
    wall_light: _light_receiver(free_shards, center, WALL, unit),
    top_light: _light_receiver(shards, center, top, unit),
  };
}

/** The lamp is `side` degrees to the right and `height` degrees up. The light goes away from it. */
function _aim_sun(side: number, height: number): Vector {
  const level = Math.cos(height * RADIANS);
  return make_vector(-Math.sin(side * RADIANS) * level, Math.sin(height * RADIANS), -Math.cos(side * RADIANS) * level);
}

function _place_top(foot: Vector, unit: number): Receiver {
  const yaw = PLINTH.yaw * RADIANS;
  const across = make_vector(Math.cos(yaw), 0, -Math.sin(yaw));
  const along = make_vector(Math.sin(yaw), 0, Math.cos(yaw));
  const middle = make_vector(foot.x + PLINTH.x * unit, foot.y, PLINTH.z * unit);
  const origin = advance(advance(middle, across, -PLINTH.half * unit), along, -PLINTH.half * unit);
  return { origin, across, along, normal: UP };
}

function _light_receiver(shards: Shard[], center: Vector, receiver: Receiver, unit: number): LightMesh {
  const patches = shards.map((shard) => land_shard(shard, center, receiver, unit * LAMP_RANGE));
  return build_mesh(patches.filter((patch) => patch !== null));
}

function _is_stopped(shard: Shard, center: Vector, top: Receiver, top_size: number): boolean {
  const patch = land_shard(shard, center, top, Infinity);
  if (!patch) return false;
  const corners = patch.red.length;
  const middle_x = patch.red.reduce((sum, corner) => sum + corner.x, 0) / corners;
  const middle_y = patch.red.reduce((sum, corner) => sum + corner.y, 0) / corners;
  return _is_between(middle_x, top_size) && _is_between(middle_y, top_size);
}

function _is_between(value: number, limit: number): boolean {
  return value > 0 && value < limit;
}

function _pack_planes({ facets }: Solid): Float32Array {
  return new Float32Array(facets.flatMap(({ plane: { normal, offset } }) => [normal.x, normal.y, normal.z, offset]));
}

/** The part of the screen that a solid covers when the eye is near. */
function _wrap_solid(solid: Solid, center: Vector, eye: Vector): Box {
  const spots = solid.facets
    .flatMap((facet) => facet.corners)
    .map((corner) => add(corner, center))
    .map(({ x, y, z }) => {
      const growth = eye.z / (eye.z - z);
      return { x: eye.x + (x - eye.x) * growth, y: eye.y + (y - eye.y) * growth };
    });
  const box = {
    left: Math.min(...spots.map((spot) => spot.x)),
    top: Math.min(...spots.map((spot) => spot.y)),
    right: Math.max(...spots.map((spot) => spot.x)),
    bottom: Math.max(...spots.map((spot) => spot.y)),
  };
  return grow_box(box, BOX_MARGIN);
}

/** One corner of a face: its place, its position on the top (or none), and its color. */
type FaceCorner = [Vector, number[], Color];

/** Three faces: front, side and top. On the screen, the plinth goes down to `bottom`, the lower edge of the room. */
function _build_plinth(top: Receiver, top_size: number, eye: Vector, bottom: number, colors: RoomColors): Float32Array {
  const place_corner = (across: number, along: number): Vector =>
    advance(advance(top.origin, top.across, across * top_size), top.along, along * top_size);
  const nearest = place_corner(1, 1);
  const low = eye.y + ((bottom - eye.y) * (eye.z - nearest.z)) / eye.z;
  const drop_corner = (corner: Vector): Vector => make_vector(corner.x, low, corner.z);
  const none = [-1, -1];
  const top_far = dim_color(colors.plinth_top, 0.7);
  const front_low = dim_color(colors.plinth_front, 0.62);
  const side_low = dim_color(colors.plinth_side, 0.6);
  const front: FaceCorner[] = [
    [place_corner(0, 1), none, colors.plinth_front],
    [place_corner(1, 1), none, colors.plinth_front],
    [drop_corner(place_corner(1, 1)), none, front_low],
    [drop_corner(place_corner(0, 1)), none, front_low],
  ];
  const side: FaceCorner[] = [
    [place_corner(1, 0), none, colors.plinth_side],
    [place_corner(1, 1), none, colors.plinth_side],
    [drop_corner(place_corner(1, 1)), none, side_low],
    [drop_corner(place_corner(1, 0)), none, side_low],
  ];
  const lid: FaceCorner[] = [
    [place_corner(0, 0), [0, 0], top_far],
    [place_corner(1, 0), [1, 0], top_far],
    [place_corner(1, 1), [1, 1], colors.plinth_top],
    [place_corner(0, 1), [0, 1], colors.plinth_top],
  ];
  return new Float32Array([front, side, lid].flatMap(_split_face));
}

/** Two triangles for each face. */
function _split_face(face: FaceCorner[]): number[] {
  return [0, 1, 2, 0, 2, 3].flatMap((corner) => {
    const [{ x, y, z }, on_top, color] = face[corner];
    return [x, y, z, ...on_top, ...color];
  });
}
