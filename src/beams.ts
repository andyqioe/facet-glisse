/**
 * Follows sunlight through a cut body.
 *
 * Sunlight is parallel and each facet is flat. Thus the light that takes one path through
 * the facets leaves as one flat-sided beam, and it makes one sharp polygon on a wall.
 * The tracer finds these beams exactly. It does not use random samples.
 */

import { clip_polygon, measure_gap } from "./solid.ts";
import type { Facet, Plane, Solid } from "./solid.ts";
import { advance, dot, find_reflectance, measure_length, reflect, refract, scale, subtract } from "./vector.ts";
import type { Vector } from "./vector.ts";

export type Optics = {
  /** Refraction index for the middle of the spectrum. */
  index: number;
  /** Difference in the index between red light and blue light. */
  fire: number;
};

/** Where the tracer stops. A small part needs less light paths than the show piece. */
export type Limits = { max_path: number; min_strength: number };

/** One beam that left the body. `red` and `blue` are the two ends of its spectrum. */
export type Shard = { red: Bundle; blue: Bundle; strength: number };

/** Parallel light: the corners of the beam on the last facet, and where it goes. */
export type Bundle = { corners: Vector[]; direction: Vector };

type Beam = { corners: Vector[]; direction: Vector; strength: number; path: number[] };

const MIN_AREA = 0.25;
const MIN_CORNERS = 3;

export function trace_shards(solid: Solid, sun: Vector, optics: Optics, limits: Limits): Shard[] {
  const shards: Shard[] = [];
  const waiting = solid.facets.map((_, facet_id) => _enter_facet(solid, facet_id, sun, optics.index));
  while (waiting.length > 0) {
    const beam = waiting.pop();
    if (!beam) continue;
    for (const part of _split_beam(solid, beam)) _meet_facet(solid, part, { sun, optics, limits, shards, waiting });
  }
  return shards;
}

type Trace = { sun: Vector; optics: Optics; limits: Limits; shards: Shard[]; waiting: (Beam | null)[] };

function _enter_facet(solid: Solid, facet_id: number, sun: Vector, index: number): Beam | null {
  const { plane, corners } = solid.facets[facet_id];
  const cos_before = -dot(sun, plane.normal);
  if (cos_before <= 0) return null;
  const direction = refract(sun, plane.normal, 1 / index);
  if (!direction) return null;
  const cos_after = -dot(direction, plane.normal);
  const passed = 1 - find_reflectance(cos_before, cos_after, 1 / index);
  const strength = (passed * cos_before) / cos_after;
  return { corners, direction, strength, path: [facet_id] };
}

/** Divides a beam between the facets that it hits. */
function _split_beam(solid: Solid, beam: Beam): Beam[] {
  const parts: Beam[] = [];
  const { center, reach } = _bound_corners(beam.corners);
  for (let facet_id = 0; facet_id < solid.facets.length; facet_id++) {
    const facet = solid.facets[facet_id];
    if (!_can_reach(facet, beam.direction, center, reach)) continue;
    const corners = _cast_onto(beam, facet);
    if (corners.length < MIN_CORNERS) continue;
    parts.push({ ...beam, corners, path: [...beam.path, facet_id] });
  }
  return parts;
}

function _can_reach(facet: Facet, direction: Vector, center: Vector, reach: number): boolean {
  const slope = dot(direction, facet.plane.normal);
  if (slope < 1e-6) return false;
  const landing = _slide_point(center, direction, facet.plane);
  const room = facet.reach + reach / slope;
  return measure_length(subtract(landing, facet.center)) < room;
}

function _cast_onto(beam: Beam, facet: Facet): Vector[] {
  let corners = beam.corners.map((corner) => _slide_point(corner, beam.direction, facet.plane));
  for (const edge of facet.edges) {
    corners = clip_polygon(corners, edge);
    if (corners.length < MIN_CORNERS) return [];
  }
  return _measure_area(corners) > MIN_AREA ? corners : [];
}

/** At a facet, one part of the light goes out and one part stays in. */
function _meet_facet(solid: Solid, beam: Beam, trace: Trace): void {
  const { normal } = solid.facets[beam.path[beam.path.length - 1]].plane;
  const { index } = trace.optics;
  const { max_path, min_strength } = trace.limits;
  const outside = refract(beam.direction, scale(normal, -1), index);
  const cos_before = dot(beam.direction, normal);
  const cos_after = outside ? dot(outside, normal) : 0;
  const kept = outside ? find_reflectance(cos_before, cos_after, index) : 1;
  const strength_out = outside ? (beam.strength * (1 - kept) * cos_before) / cos_after : 0;
  if (strength_out > min_strength) trace.shards.push(_spread_colors(solid, beam, strength_out, trace));
  const strength_in = beam.strength * kept;
  const is_done = strength_in < min_strength || beam.path.length >= max_path;
  if (is_done) return;
  trace.waiting.push({ ...beam, direction: reflect(beam.direction, normal), strength: strength_in });
}

/** Follows the same path again with the red index and with the blue index. */
function _spread_colors(solid: Solid, beam: Beam, strength: number, trace: Trace): Shard {
  const { sun, optics } = trace;
  const planes = beam.path.map((facet_id) => solid.facets[facet_id].plane);
  const middle = _find_route(planes, sun, optics.index) as Vector[];
  const starts = beam.corners.map((corner) => _rewind_point(corner, planes, middle));
  const follow = (index: number): Bundle => {
    const route = _find_route(planes, sun, index) ?? middle;
    const corners = starts.map((start) => _replay_point(start, planes, route));
    return { corners, direction: route[route.length - 1] };
  };
  return { red: follow(optics.index - optics.fire / 2), blue: follow(optics.index + optics.fire / 2), strength };
}

/** The direction after each facet of a path. Returns null when this color cannot leave. */
function _find_route(planes: Plane[], sun: Vector, index: number): Vector[] | null {
  const first = refract(sun, planes[0].normal, 1 / index);
  if (!first) return null;
  const route = [first];
  for (const plane of planes.slice(1, -1)) route.push(reflect(route[route.length - 1], plane.normal));
  const last_normal = scale(planes[planes.length - 1].normal, -1);
  const outside = refract(route[route.length - 1], last_normal, index);
  if (!outside) return null;
  return [...route, outside];
}

function _rewind_point(point: Vector, planes: Plane[], route: Vector[]): Vector {
  let current = point;
  for (let step = planes.length - 2; step >= 0; step--) current = _slide_point(current, route[step], planes[step]);
  return current;
}

function _replay_point(point: Vector, planes: Plane[], route: Vector[]): Vector {
  let current = point;
  for (let step = 1; step < planes.length; step++) current = _slide_point(current, route[step - 1], planes[step]);
  return current;
}

function _slide_point(point: Vector, direction: Vector, plane: Plane): Vector {
  return advance(point, direction, -measure_gap(plane, point) / dot(direction, plane.normal));
}

function _bound_corners(corners: Vector[]): { center: Vector; reach: number } {
  let center = { x: 0, y: 0, z: 0 };
  for (const corner of corners) center = advance(center, corner, 1 / corners.length);
  let reach = 0;
  for (const corner of corners) reach = Math.max(reach, measure_length(subtract(corner, center)));
  return { center, reach };
}

/** Area of a flat polygon in space. */
function _measure_area(corners: Vector[]): number {
  const [origin] = corners;
  let sum = { x: 0, y: 0, z: 0 };
  for (let index = 1; index + 1 < corners.length; index++) {
    const left = subtract(corners[index], origin);
    const right = subtract(corners[index + 1], origin);
    sum = _add_cross(sum, left, right);
  }
  return measure_length(sum) / 2;
}

function _add_cross(sum: Vector, left: Vector, right: Vector): Vector {
  return {
    x: sum.x + left.y * right.z - left.z * right.y,
    y: sum.y + left.z * right.x - left.x * right.z,
    z: sum.z + left.x * right.y - left.y * right.x,
  };
}
