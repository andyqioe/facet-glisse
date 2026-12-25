import assert from "node:assert/strict";
import { test } from "node:test";
import type { Shard } from "../src/beams.ts";
import { land_shard, WALL } from "../src/landing.ts";
import type { Patch } from "../src/landing.ts";
import { build_mesh, FLOATS_PER_VERTEX } from "../src/light_mesh.ts";
import { COLOR_COUNT, split_white } from "../src/spectrum.ts";
import { make_vector, normalize } from "../src/vector.ts";

const SQUARE = [make_vector(-20, -20, 0), make_vector(20, -20, 0), make_vector(20, 20, 0), make_vector(-20, 20, 0)];
const make_shard = (direction = make_vector(0, 0, -1)): Shard => {
  const bundle = { corners: SQUARE, direction };
  return { red: bundle, blue: bundle, strength: 0.8 };
};

test("a straight beam lands at the same place, with the same light", () => {
  const patch = land_shard(make_shard(), make_vector(100, 50, 30), WALL, Infinity) as Patch;
  assert.deepEqual(patch.red[0], { x: 80, y: 30 });
  assert.equal(patch.range, 30);
  assert.equal(patch.strength, 0.8);
});

test("a beam with a slope lands to the side and gets weaker", () => {
  const patch = land_shard(make_shard(normalize(make_vector(-1, 0, -1))), make_vector(0, 0, 30), WALL, Infinity) as Patch;
  assert.ok(Math.abs(patch.red[0].x + 50) < 1e-9);
  assert.ok(Math.abs(patch.strength - 0.8 * Math.SQRT1_2) < 1e-9);
});

test("a beam that goes away from the wall makes no patch", () => {
  assert.equal(land_shard(make_shard(make_vector(0, 0, 1)), make_vector(0, 0, 30), WALL, Infinity), null);
});

test("a near lamp makes the patch larger, but the total light stays the same", () => {
  const near = land_shard(make_shard(), make_vector(0, 0, 300), WALL, 300) as Patch;
  const width = Math.max(...near.red.map((corner) => corner.x)) - Math.min(...near.red.map((corner) => corner.x));
  assert.equal(width, 80);
  assert.ok(Math.abs(near.strength * width * width - 0.8 * 1600) < 1e-6);
});

test("the mesh holds the light of its patch", () => {
  const patch = land_shard(make_shard(), make_vector(0, 0, 30), WALL, Infinity) as Patch;
  const { vertices, indexes } = build_mesh([patch]);
  let total = 0;
  for (let start = 0; start < indexes.length; start += 3) {
    const corners = [0, 1, 2].map((step) => read_vertex(vertices, indexes[start + step]));
    const [first, second, third] = corners;
    const area = Math.abs((second.x - first.x) * (third.y - first.y) - (second.y - first.y) * (third.x - first.x)) / 2;
    total += (area * corners.reduce((sum, corner) => sum + corner.light, 0)) / 3;
  }
  assert.ok(Math.abs(total / (0.8 * 1600) - 1) < 0.03, `ratio ${total / 1280}`);
});

function read_vertex(vertices: Float32Array, id: number): { x: number; y: number; light: number } {
  const start = id * FLOATS_PER_VERTEX;
  const [red_x, red_y, , , shift_x, shift_y, cover, strength] = vertices.slice(start, start + FLOATS_PER_VERTEX);
  return { x: red_x + shift_x, y: red_y + shift_y, light: Math.min(cover, 1) * strength };
}

test("all colors together make white light", () => {
  const tints = split_white();
  assert.equal(tints.length, COLOR_COUNT * 3);
  for (const channel of [0, 1, 2]) {
    const sum = tints.filter((_, index) => index % 3 === channel).reduce((total, tint) => total + tint, 0);
    assert.ok(Math.abs(sum - 1) < 1e-6);
  }
});
