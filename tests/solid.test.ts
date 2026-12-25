import assert from "node:assert/strict";
import { test } from "node:test";
import { cut_crystal } from "../src/crystal.ts";
import { build_solid, clip_polygon, measure_gap, place_plane } from "../src/solid.ts";
import type { Solid } from "../src/solid.ts";
import { make_vector, scale } from "../src/vector.ts";

const TURNS = [0, 80, 236];
const FACET_COUNT = 23;

/** Euler: corners - edges + facets = 2 for each closed convex solid. */
function assert_closed(solid: Solid): void {
  const spots = solid.facets.flatMap((facet) => facet.corners);
  const corners: typeof spots = [];
  for (const spot of spots) {
    const is_known = corners.some(({ x, y, z }) => Math.hypot(x - spot.x, y - spot.y, z - spot.z) < 1e-3);
    if (!is_known) corners.push(spot);
  }
  assert.equal(corners.length - spots.length / 2 + solid.facets.length, 2);
}

test("a cube has six square facets", () => {
  const axes = [make_vector(1, 0, 0), make_vector(0, 1, 0), make_vector(0, 0, 1)];
  const ways = axes.flatMap((axis) => [axis, scale(axis, -1)]);
  const cube = build_solid(ways.map((normal) => ({ normal, offset: 5 })));
  assert.deepEqual(cube.facets.map((facet) => facet.corners.length), [4, 4, 4, 4, 4, 4]);
  assert_closed(cube);
});

test("a cut keeps only the part of a polygon that is inside", () => {
  const square = [make_vector(0, 0, 0), make_vector(4, 0, 0), make_vector(4, 4, 0), make_vector(0, 4, 0)];
  const half = clip_polygon(square, place_plane(make_vector(1, 0, 0), make_vector(1, 0, 0)));
  assert.equal(half.length, 4);
  assert.equal(Math.max(...half.map((corner) => corner.x)), 1);
  assert.equal(clip_polygon(square, place_plane(make_vector(-1, 0, 0), make_vector(1, 0, 0))).length, 0);
});

test("the crystal is a closed solid with 23 facets", () => {
  for (const turn of TURNS) {
    const crystal = cut_crystal(300, turn);
    assert.equal(crystal.facets.length, FACET_COUNT);
    assert_closed(crystal);
  }
});

test("no corner of the crystal is outside of one of its planes", () => {
  for (const { facets } of TURNS.map((turn) => cut_crystal(300, turn))) {
    const corners = facets.flatMap((facet) => facet.corners);
    const gaps = facets.flatMap(({ plane }) => corners.map((corner) => measure_gap(plane, corner)));
    assert.ok(Math.max(...gaps) < 1e-6);
  }
});
