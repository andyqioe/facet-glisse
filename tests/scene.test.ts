import assert from "node:assert/strict";
import { test } from "node:test";
import { ease_scene, LAMPS } from "../src/scene.ts";
import type { Scene } from "../src/scene.ts";

const FRAME_MS = 16;
const MORNING: Scene = { ...LAMPS.MORNING, power: 1, turn: 80, fire: 0.02, place: 0.8, zoom: 1.7 };
const EVENING: Scene = { ...LAMPS.EVENING, power: 0, turn: 20, fire: 0, place: 0.5, zoom: 1 };

/** All scenes from the first to the last. The last one is the target. */
function list_steps(first: Scene, target: Scene): Scene[] {
  const scenes = [first];
  while (scenes[scenes.length - 1] !== target) scenes.push(ease_scene(scenes[scenes.length - 1], target, FRAME_MS));
  return scenes;
}

test("the scene reaches its target in less than 2 seconds, and stops there", () => {
  const scenes = list_steps(MORNING, EVENING);
  assert.ok(scenes.length * FRAME_MS < 2000, `${scenes.length} frames`);
  assert.equal(ease_scene(EVENING, EVENING, FRAME_MS), EVENING);
});

test("each value goes to its target and not past it", () => {
  const scenes = list_steps(MORNING, EVENING);
  for (const name of Object.keys(MORNING) as (keyof Scene)[]) {
    const values = scenes.map((scene) => scene[name]);
    assert.ok(values.every((value, i) => i === 0 || value <= values[i - 1]), name);
  }
});
