import assert from "node:assert/strict";
import { test } from "node:test";
import { dot, find_reflectance, make_vector, measure_length, normalize, reflect, refract } from "../src/vector.ts";

const UP = make_vector(0, 0, 1);

test("refract obeys Snell's law", () => {
  for (const angle of [5, 20, 45, 70, 85]) {
    const sine = Math.sin((angle * Math.PI) / 180);
    const inside = refract(make_vector(sine, 0, -Math.sqrt(1 - sine * sine)), UP, 1 / 1.55);
    assert.ok(inside);
    assert.ok(Math.abs(inside.x * 1.55 - sine) < 1e-12);
    assert.ok(Math.abs(measure_length(inside) - 1) < 1e-12);
  }
});

test("light stays inside when its angle is too flat", () => {
  const critical = Math.asin(1 / 1.55);
  const aim = (angle: number) => make_vector(Math.sin(angle), 0, -Math.cos(angle));
  assert.equal(refract(aim(critical + 0.01), UP, 1.55), null);
  assert.ok(refract(aim(critical - 0.01), UP, 1.55));
});

test("a mirror keeps the length and turns the direction over", () => {
  const direction = normalize(make_vector(0.3, -0.2, -0.9));
  const mirrored = reflect(direction, UP);
  assert.ok(Math.abs(measure_length(mirrored) - 1) < 1e-12);
  assert.ok(Math.abs(dot(mirrored, UP) + dot(direction, UP)) < 1e-12);
});

test("a clear surface reflects 4.7 percent of straight light at index 1.55", () => {
  assert.ok(Math.abs(find_reflectance(1, 1, 1 / 1.55) - (0.55 / 2.55) ** 2) < 1e-12);
});
