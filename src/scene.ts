/** What a room shows: where the lamp is, and how the crystal stands. */

/** Where the lamp is, in degrees: to the right of the reader, and above the floor. */
export type Lamp = { side: number; height: number };

export type Scene = Lamp & {
  /** Brightness of the lamp. 0 is off, and 1 is the brightness that all colors are made for. */
  power: number;
  /** Turn of the crystal on its plinth, in degrees. */
  turn: number;
  /** Difference between the refraction of red light and of blue light. It makes the colored fringes. */
  fire: number;
  /** Where the crystal stands, from the left edge of the room (0) to the right edge (1). */
  place: number;
  /** Size of the crystal. At 1, it is about half as high as the room. */
  zoom: number;
};

/** Three lamps that give good light. */
export const LAMPS = {
  MORNING: { side: 48, height: 21 },
  NOON: { side: 30, height: 36 },
  EVENING: { side: 40, height: 6 },
} satisfies Record<string, Lamp>;

const EASE_MS = 150;
/** A smaller difference than this is not visible. */
const REST: Scene = { side: 0.02, height: 0.02, power: 2e-3, turn: 0.05, fire: 1e-4, place: 1e-4, zoom: 1e-3 };

/** Moves the scene nearer to its target. The last step returns the target itself. */
export function ease_scene(current: Scene, target: Scene, elapsed_ms: number): Scene {
  const names = Object.keys(REST) as (keyof Scene)[];
  const is_near = names.every((name) => Math.abs(target[name] - current[name]) < REST[name]);
  if (is_near) return target;
  const share = 1 - Math.exp(-elapsed_ms / EASE_MS);
  const steps = names.map((name) => [name, current[name] + (target[name] - current[name]) * share]);
  return Object.fromEntries(steps) as Scene;
}
