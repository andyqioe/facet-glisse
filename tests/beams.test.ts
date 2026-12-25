/**
 * Compares the exact shards with a second method: many single rays that go through the same solid.
 * The two methods share only the vector math and the random numbers.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { trace_shards } from "../src/beams.ts";
import type { Shard } from "../src/beams.ts";
import { cut_crystal } from "../src/crystal.ts";
import { measure_gap } from "../src/solid.ts";
import type { Solid } from "../src/solid.ts";
import { add, advance, cross, dot, find_reflectance, make_vector, measure_length } from "../src/vector.ts";
import { normalize, reflect, refract, scale, subtract } from "../src/vector.ts";
import type { Vector } from "../src/vector.ts";

const INDEX = 1.55;
const SUN = normalize(make_vector(-0.62, 0.35, -0.7));
const LIMITS = { max_path: 7, min_strength: 0 };
const RAY_COUNT = 40000;
const SEED = 12345;

const TURNS = [0, 80, 236];

type Exit = { point: Vector; direction: Vector; energy: number };

/** The light that goes in on one px of each facet, times the size of the facet. */
function measure_flow(solid: Solid): number {
  return solid.facets.reduce((sum, { plane, corners }) => sum + measure_area(corners) * Math.max(-dot(SUN, plane.normal), 0), 0);
}

/** A vector that is normal to the polygon. Its length is the area. */
function find_spread(corners: Vector[]): Vector {
  let sum = make_vector(0, 0, 0);
  for (let index = 1; index + 1 < corners.length; index++) {
    sum = add(sum, cross(subtract(corners[index], corners[0]), subtract(corners[index + 1], corners[0])));
  }
  return scale(sum, 0.5);
}

const measure_area = (corners: Vector[]) => measure_length(find_spread(corners));

/** Strength is the light on one square px across the beam. */
function measure_shard({ red, strength }: Shard): number {
  return strength * Math.abs(dot(red.direction, find_spread(red.corners)));
}

/** A small source of random numbers. Each run gives the same numbers. */
function start_dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** The first facet in the way of a ray that is inside the solid. */
function hit_facet(solid: Solid, origin: Vector, direction: Vector, skip: number): { range: number; facet_id: number } {
  let nearest = { range: Infinity, facet_id: -1 };
  solid.facets.forEach(({ plane }, facet_id) => {
    const slope = dot(direction, plane.normal);
    const is_ahead = slope > 1e-9 && facet_id !== skip;
    if (!is_ahead) return;
    const range = -measure_gap(plane, origin) / slope;
    if (range < nearest.range) nearest = { range, facet_id };
  });
  return nearest;
}

/** Follows one ray from the lamp. Each time that a part of it leaves, `note_exit` gets that part. */
function follow_ray(solid: Solid, start: Vector, facet_id: number, energy: number, note_exit: (exit: Exit) => void): void {
  const { normal } = solid.facets[facet_id].plane;
  let direction = refract(SUN, normal, 1 / INDEX) as Vector;
  let left = energy * (1 - find_reflectance(-dot(SUN, normal), -dot(direction, normal), 1 / INDEX));
  let point = start;
  let current = facet_id;
  for (let path = 2; path <= LIMITS.max_path; path++) {
    const hit = hit_facet(solid, point, direction, current);
    point = advance(point, direction, hit.range);
    current = hit.facet_id;
    const way_out = solid.facets[current].plane.normal;
    const outside = refract(direction, scale(way_out, -1), INDEX);
    const kept = outside ? find_reflectance(dot(direction, way_out), dot(outside, way_out), INDEX) : 1;
    if (outside) note_exit({ point, direction: outside, energy: left * (1 - kept) });
    left *= kept;
    direction = reflect(direction, way_out);
  }
}

/** A random point on a facet: picks a triangle by its size, then a point in it. */
function pick_point(corners: Vector[], roll: () => number): Vector {
  const triangles = corners.slice(2).map((corner, index) => [corners[0], corners[index + 1], corner]);
  let ticket = roll() * measure_area(corners);
  const triangle = triangles.find((sides) => (ticket -= measure_area(sides)) <= 0) ?? triangles[0];
  const root = Math.sqrt(roll());
  const along = roll();
  return add(add(scale(triangle[0], 1 - root), scale(triangle[1], root * (1 - along))), scale(triangle[2], root * along));
}

function shoot_rays(solid: Solid): Exit[] {
  const roll = start_dice(SEED);
  const exits: Exit[] = [];
  const flow = measure_flow(solid);
  solid.facets.forEach(({ plane, corners }, facet_id) => {
    const share = (measure_area(corners) * Math.max(-dot(SUN, plane.normal), 0)) / flow;
    const count = Math.round(share * RAY_COUNT);
    for (let ray = 0; ray < count; ray++) {
      follow_ray(solid, pick_point(corners, roll), facet_id, (flow * share) / count, (exit) => exits.push(exit));
    }
  });
  return exits;
}

const sum_energy = (exits: Exit[]) => exits.reduce((sum, exit) => sum + exit.energy, 0);

for (const turn of TURNS) {
  const name = `crystal at ${turn} degrees`;
  const solid = cut_crystal(200, turn);
  const shards = trace_shards(solid, SUN, { index: INDEX, fire: 0 }, LIMITS);
  const exits = shoot_rays(solid);

  test(`${name}: the shards never hold more light than the lamp gives`, () => {
    const total = shards.reduce((sum, shard) => sum + measure_shard(shard), 0);
    assert.ok(total < measure_flow(solid));
    assert.ok(total > measure_flow(solid) * 0.5);
  });

  test(`${name}: the shards hold the same light as ${RAY_COUNT} single rays`, () => {
    const total = shards.reduce((sum, shard) => sum + measure_shard(shard), 0);
    assert.ok(Math.abs(total / sum_energy(exits) - 1) < 0.01, `ratio ${total / sum_energy(exits)}`);
  });

  test(`${name}: the light goes in the same directions`, () => {
    const mean = (parts: { direction: Vector; energy: number }[]) =>
      parts.reduce((sum, { direction, energy }) => add(sum, scale(direction, energy)), make_vector(0, 0, 0));
    const by_shards = mean(shards.map((shard) => ({ direction: shard.red.direction, energy: measure_shard(shard) })));
    const by_rays = mean(exits);
    assert.ok(measure_length(subtract(by_shards, by_rays)) < 0.01 * measure_flow(solid));
  });

  test(`${name}: each strong ray leaves inside a shard with the same direction`, () => {
    const strong = exits.filter((exit) => exit.energy > (0.2 * measure_flow(solid)) / RAY_COUNT).slice(0, 4000);
    const missed = strong.filter((exit) => !shards.some((shard) => holds_exit(shard, exit)));
    assert.ok(missed.length < strong.length * 0.01, `${missed.length} of ${strong.length} rays missed`);
  });
}

function holds_exit(shard: Shard, exit: Exit): boolean {
  const { corners, direction } = shard.red;
  if (dot(direction, exit.direction) < 1 - 1e-9) return false;
  const turn = cross(subtract(corners[1], corners[0]), subtract(corners[2], corners[0]));
  return corners.every((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    return dot(cross(subtract(next, corner), subtract(exit.point, corner)), turn) >= -1e-3 * measure_length(turn);
  });
}

test("blue light bends more than red light", () => {
  const shards = trace_shards(cut_crystal(200, 80), SUN, { index: INDEX, fire: 0.04 }, LIMITS);
  const widths = shards.map((shard) => measure_length(subtract(shard.red.direction, shard.blue.direction)));
  assert.ok(Math.max(...widths) > 1e-2);
});
