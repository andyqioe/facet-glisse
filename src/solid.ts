/** A cut body: a convex solid that is the common space behind a list of planes. */

import { add, advance, cross, dot, make_vector, measure_length, normalize, scale, subtract } from "./vector.ts";
import type { Vector } from "./vector.ts";

/** Points with dot(normal, point) <= offset are inside. */
export type Plane = { normal: Vector; offset: number };

export type Facet = {
  plane: Plane;
  corners: Vector[];
  /** Planes through the facet edges. A point of the facet is inside all of them. */
  edges: Plane[];
  center: Vector;
  reach: number;
};

export type Solid = { facets: Facet[] };

const MIN_CORNERS = 3;
const MIN_EDGE = 1e-4;

export function place_plane(point: Vector, normal: Vector): Plane {
  const unit = normalize(normal);
  return { normal: unit, offset: dot(unit, point) };
}

/** Signed distance: negative inside, positive outside. */
export function measure_gap(plane: Plane, point: Vector): number {
  return dot(plane.normal, point) - plane.offset;
}

/** Keeps the part of a flat polygon that is inside a plane. */
export function clip_polygon(corners: Vector[], plane: Plane): Vector[] {
  if (_is_inside(corners, plane)) return corners;
  const kept: Vector[] = [];
  let start = corners[corners.length - 1];
  let start_gap = measure_gap(plane, start);
  for (const end of corners) {
    const end_gap = measure_gap(plane, end);
    if (start_gap * end_gap < 0) kept.push(_cut_edge(start, end, start_gap / (start_gap - end_gap)));
    if (end_gap <= 0) kept.push(end);
    start = end;
    start_gap = end_gap;
  }
  return kept;
}

export function build_solid(planes: Plane[]): Solid {
  const reach = 4 * Math.max(...planes.map((plane) => Math.abs(plane.offset)));
  const facets = planes
    .map((plane) => _cut_facet(plane, planes, reach))
    .filter((corners) => corners !== null);
  return { facets };
}

/** Most polygons that the tracer cuts are fully inside, so this test saves much time. */
function _is_inside(corners: Vector[], plane: Plane): boolean {
  for (const corner of corners) {
    if (measure_gap(plane, corner) > 0) return false;
  }
  return true;
}

function _cut_edge(start: Vector, end: Vector, amount: number): Vector {
  return advance(start, subtract(end, start), amount);
}

function _cut_facet(plane: Plane, planes: Plane[], reach: number): Facet | null {
  let corners = _spread_sheet(plane, reach);
  for (const other of planes) {
    if (other === plane) continue;
    corners = clip_polygon(corners, other);
  }
  corners = _drop_twins(corners);
  if (corners.length < MIN_CORNERS) return null;
  return _describe_facet(plane, corners);
}

/** A large square on the plane. The other planes cut it to size. */
function _spread_sheet(plane: Plane, reach: number): Vector[] {
  const { normal } = plane;
  const helper = Math.abs(normal.z) < 0.9 ? make_vector(0, 0, 1) : make_vector(1, 0, 0);
  const across = normalize(cross(helper, normal));
  const along = cross(normal, across);
  const middle = scale(normal, plane.offset);
  const place = (side: number, height: number) =>
    advance(advance(middle, across, side * reach), along, height * reach);
  return [place(-1, -1), place(1, -1), place(1, 1), place(-1, 1)];
}

function _drop_twins(corners: Vector[]): Vector[] {
  return corners.filter((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    return measure_length(subtract(next, corner)) > MIN_EDGE;
  });
}

function _describe_facet(plane: Plane, corners: Vector[]): Facet {
  const center = scale(corners.reduce(add), 1 / corners.length);
  const edges = corners.map((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    return place_plane(corner, cross(subtract(next, corner), plane.normal));
  });
  const reach = Math.max(...corners.map((corner) => measure_length(subtract(corner, center))));
  return { plane, corners, edges, center, reach };
}
