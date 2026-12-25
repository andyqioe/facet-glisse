import assert from "node:assert/strict";
import { test } from "node:test";
import type { RoomColors } from "../src/colors.ts";
import { LAMPS } from "../src/scene.ts";
import { plan_stand } from "../src/stand.ts";

const GREY: [number, number, number] = [0.2, 0.2, 0.2];
const COLORS: RoomColors = {
  wall_cool: GREY,
  wall_warm: GREY,
  wall_lit: GREY,
  plinth_top: GREY,
  plinth_front: GREY,
  plinth_side: GREY,
};
const SCENE = { ...LAMPS.MORNING, power: 1, turn: 80, fire: 0.02, place: 0.8, zoom: 1 };
const SIZES = [
  { width: 390, height: 640 },
  { width: 740, height: 320 },
  { width: 1680, height: 900 },
];

test("the crystal stands where `place` puts it, in each size of the room", () => {
  for (const size of SIZES) {
    const { box } = plan_stand(size, SCENE, COLORS);
    const middle = (box.left + box.right) / 2 / size.width;
    assert.ok(Math.abs(middle - SCENE.place) < 0.08, `${size.width} px: ${middle}`);
  }
});

test("at zoom 1, the crystal is about half as high as the room", () => {
  for (const size of SIZES) {
    const { box } = plan_stand(size, SCENE, COLORS);
    const share = (box.bottom - box.top) / size.height;
    assert.ok(Math.abs(share - 0.5) < 0.05, `${size.height} px: ${share}`);
  }
});
