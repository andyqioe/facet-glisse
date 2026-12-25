/**
 * Turns patches of light into triangles for the GPU.
 *
 * Each patch gets three rings: an outer ring with no light, an edge ring with full light, and
 * a core ring where the bright rim ends. The GPU blends between the rings, so the edges stay
 * smooth at all sizes. The sun is not a point: an edge gets softer when the light goes farther.
 */

import type { Patch, Point } from "./landing.ts";
import { COLOR_COUNT } from "./spectrum.ts";

export type LightMesh = { vertices: Float32Array<ArrayBuffer>; indexes: Uint32Array<ArrayBuffer> };

/** red x y, blue x y, shift x y, cover, strength, rim */
export const FLOATS_PER_VERTEX = 9;

const RINGS = 3;
const SUN_SIZE = 0.0048;
const MIN_FEATHER = 0.4;
/** Two color samples next to each other must blend, or the eye sees stripes. */
const COLOR_BLEND = 0.62;
const RIM_WIDTH = 2.2;
/** Some edges of a real shard are brighter, because the polish rounds the facet edges. */
const MAX_RIM = 0.9;
const MAX_MITER = 3;
/** Fringes stay thin, as in the photo. A patch with a wider spread, in px, becomes weak. */
const MAX_FRINGE = 16;
const MIN_SIZE = 1e-3;
/** A cut facet is not fully flat, so one side of its patch is brighter. */
const RAMP = 0.62;

type Outline = {
  patch: Patch;
  miters: Point[];
  feather: number;
  inset: number;
  core: number;
  /** One value for each corner. */
  strengths: number[];
};

export function build_mesh(patches: Patch[]): LightMesh {
  const outlines = patches.map(_describe_outline).filter((outline) => outline !== null);
  const corner_count = outlines.reduce((sum, outline) => sum + outline.miters.length, 0);
  const vertices = new Float32Array(corner_count * RINGS * FLOATS_PER_VERTEX);
  const indexes = new Uint32Array(outlines.reduce((sum, outline) => sum + _count_indexes(outline), 0));
  let vertex_start = 0;
  let index_start = 0;
  for (const outline of outlines) {
    _write_rings(vertices, vertex_start, outline);
    _write_triangles(indexes, index_start, vertex_start, outline.miters.length);
    vertex_start += outline.miters.length * RINGS;
    index_start += _count_indexes(outline);
  }
  return { vertices, indexes };
}

function _describe_outline(patch: Patch): Outline | null {
  const middle = patch.red.map((red, index) => _halve(red, patch.blue[index]));
  const area = _measure_area(middle);
  const border = _measure_border(middle);
  if (Math.abs(area) < MIN_SIZE) return null;
  const spread = _measure_spread(patch);
  const feather = Math.max(MIN_FEATHER + patch.range * SUN_SIZE, (spread / COLOR_COUNT) * COLOR_BLEND);
  const room = Math.abs(area) / border;
  const inset = Math.min(feather, room);
  const core = Math.min(inset + RIM_WIDTH + feather, room * 1.001);
  const spill = (border * (feather - inset)) / 2;
  const calm = 1 / (1 + (spread / MAX_FRINGE) ** 2);
  const strength = patch.strength * calm * (Math.abs(area) / (Math.abs(area) + spill));
  const strengths = _ramp_light(middle, patch.strength).map((share) => share * strength);
  return { patch, miters: _find_miters(middle, Math.sign(area)), feather, inset, core, strengths };
}

/** The distance between the red end and the blue end of the patch. */
function _measure_spread(patch: Patch): number {
  return Math.max(...patch.red.map((red, index) => Math.hypot(red.x - patch.blue[index].x, red.y - patch.blue[index].y)));
}

function _count_indexes(outline: Outline): number {
  const corners = outline.miters.length;
  return (corners * 4 + corners - 2) * 3;
}

function _write_rings(vertices: Float32Array, vertex_start: number, outline: Outline): void {
  const corners = outline.miters.length;
  for (let corner = 0; corner < corners; corner++) {
    _write_vertex(vertices, vertex_start + corner, outline, corner, outline.feather, 0);
    _write_vertex(vertices, vertex_start + corners + corner, outline, corner, -outline.inset, 1);
    _write_vertex(vertices, vertex_start + corners * 2 + corner, outline, corner, -outline.core, 2);
  }
}

function _write_vertex(
  vertices: Float32Array,
  vertex_id: number,
  outline: Outline,
  corner: number,
  shift: number,
  cover: number,
): void {
  const { patch, miters, strengths } = outline;
  const red = patch.red[corner];
  const blue = patch.blue[corner];
  const rim = _draw_noise(corner, patch.strength) * MAX_RIM;
  const start = vertex_id * FLOATS_PER_VERTEX;
  vertices[start] = red.x;
  vertices[start + 1] = red.y;
  vertices[start + 2] = blue.x;
  vertices[start + 3] = blue.y;
  vertices[start + 4] = miters[corner].x * shift;
  vertices[start + 5] = miters[corner].y * shift;
  vertices[start + 6] = cover;
  vertices[start + 7] = strengths[corner];
  vertices[start + 8] = rim;
}

/** Two bands of quads between the rings, then a fan for the core. */
function _write_triangles(indexes: Uint32Array, index_start: number, vertex_start: number, corners: number): void {
  let cursor = index_start;
  const push = (...ids: number[]) => {
    for (const id of ids) indexes[cursor++] = vertex_start + id;
  };
  for (let corner = 0; corner < corners; corner++) {
    const next = (corner + 1) % corners;
    push(corner, next, corners + corner, corners + corner, next, corners + next);
    push(corners + corner, corners + next, corners * 2 + corner);
    push(corners * 2 + corner, corners + next, corners * 2 + next);
  }
  for (let corner = 1; corner + 1 < corners; corner++) {
    push(corners * 2, corners * 2 + corner, corners * 2 + corner + 1);
  }
}

/** Share of the light at each corner. The mean of a patch stays near 1. */
function _ramp_light(corners: Point[], seed: number): number[] {
  const angle = _draw_noise(corners.length, seed) * 2 * Math.PI;
  const heights = corners.map(({ x, y }) => x * Math.cos(angle) + y * Math.sin(angle));
  const low = Math.min(...heights);
  const reach = Math.max(Math.max(...heights) - low, MIN_SIZE);
  return heights.map((height) => 1 - RAMP / 2 + (RAMP * (height - low)) / reach);
}

/** The same patch gets the same number from 0 to 1 each time. */
function _draw_noise(index: number, seed: number): number {
  const noise = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return noise - Math.floor(noise);
}

function _find_miters(corners: Point[], turn: number): Point[] {
  return corners.map((corner, index) => {
    const before = corners[(index + corners.length - 1) % corners.length];
    const after = corners[(index + 1) % corners.length];
    const arrive = _find_normal(before, corner, turn);
    const leave = _find_normal(corner, after, turn);
    const spread = Math.max(1 + arrive.x * leave.x + arrive.y * leave.y, 2 / (MAX_MITER * MAX_MITER));
    return { x: (arrive.x + leave.x) / spread, y: (arrive.y + leave.y) / spread };
  });
}

/** Unit vector that points out of the polygon at one edge. */
function _find_normal(start: Point, end: Point, turn: number): Point {
  const length = Math.max(Math.hypot(end.x - start.x, end.y - start.y), 1e-6);
  return { x: (turn * (end.y - start.y)) / length, y: (-turn * (end.x - start.x)) / length };
}

function _measure_area(corners: Point[]): number {
  return corners.reduce((sum, corner, index) => {
    const next = corners[(index + 1) % corners.length];
    return sum + (corner.x * next.y - next.x * corner.y) / 2;
  }, 0);
}

function _measure_border(corners: Point[]): number {
  return corners.reduce((sum, corner, index) => {
    const next = corners[(index + 1) % corners.length];
    return sum + Math.hypot(next.x - corner.x, next.y - corner.y);
  }, 0);
}

function _halve(left: Point, right: Point): Point {
  return { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
}
