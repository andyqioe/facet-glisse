/** Where a beam lands: on the wall, or on the top of the plinth. */

import type { Bundle, Shard } from "./beams.ts";
import { add, dot, find_middle, subtract } from "./vector.ts";
import type { Vector } from "./vector.ts";

export type Point = { x: number; y: number };

/** A flat surface with its own 2D axes. */
export type Receiver = { origin: Vector; across: Vector; along: Vector; normal: Vector };

/** One polygon of light on a receiver. */
export type Patch = { red: Point[]; blue: Point[]; range: number; strength: number };

const MAX_RANGE = 6000;
/** Light that goes along the receiver does not land. */
const MIN_FACING = 1e-3;

export const WALL: Receiver = {
  origin: { x: 0, y: 0, z: 0 },
  across: { x: 1, y: 0, z: 0 },
  along: { x: 0, y: 1, z: 0 },
  normal: { x: 0, y: 0, z: 1 },
};

/**
 * `center` is the position of the body that the shard comes from.
 * `lamp_range` is the distance to the lamp. A near lamp makes the patches larger.
 */
export function land_shard(shard: Shard, center: Vector, receiver: Receiver, lamp_range: number): Patch | null {
  const red = _land_bundle(shard.red, center, receiver);
  const blue = _land_bundle(shard.blue, center, receiver);
  if (!red || !blue) return null;
  const facing = -dot(shard.red.direction, receiver.normal);
  const range = _measure_range(add(find_middle(shard.red.corners), center), shard.red.direction, receiver);
  const growth = 1 + range / lamp_range;
  const strength = (shard.strength * facing) / (growth * growth);
  return { red: _grow_patch(red, growth), blue: _grow_patch(blue, growth), range, strength };
}

function _grow_patch(corners: Point[], growth: number): Point[] {
  const middle = { x: 0, y: 0 };
  for (const corner of corners) {
    middle.x += corner.x / corners.length;
    middle.y += corner.y / corners.length;
  }
  return corners.map((corner) => ({
    x: middle.x + (corner.x - middle.x) * growth,
    y: middle.y + (corner.y - middle.y) * growth,
  }));
}

function _land_bundle(bundle: Bundle, center: Vector, receiver: Receiver): Point[] | null {
  const facing = -dot(bundle.direction, receiver.normal);
  if (facing < MIN_FACING) return null;
  return bundle.corners.map((corner) => _land_corner(add(corner, center), bundle.direction, receiver));
}

function _land_corner(corner: Vector, direction: Vector, receiver: Receiver): Point {
  const { origin, across, along } = receiver;
  const range = _measure_range(corner, direction, receiver);
  const offset = subtract(corner, origin);
  return {
    x: dot(offset, across) + dot(direction, across) * range,
    y: dot(offset, along) + dot(direction, along) * range,
  };
}

/** The distance that the light goes before it lands. */
function _measure_range(corner: Vector, direction: Vector, { origin, normal }: Receiver): number {
  const height = dot(subtract(corner, origin), normal);
  return Math.min(height / -dot(direction, normal), MAX_RANGE);
}
