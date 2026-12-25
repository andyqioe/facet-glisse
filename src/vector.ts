/** Small 3D vector math. x goes right, y goes down, z goes from the wall to the reader. */

export type Vector = { x: number; y: number; z: number };

export function make_vector(x: number, y: number, z: number): Vector {
  return { x, y, z };
}

export function add(left: Vector, right: Vector): Vector {
  return { x: left.x + right.x, y: left.y + right.y, z: left.z + right.z };
}

export function subtract(left: Vector, right: Vector): Vector {
  return { x: left.x - right.x, y: left.y - right.y, z: left.z - right.z };
}

export function scale(source: Vector, factor: number): Vector {
  return { x: source.x * factor, y: source.y * factor, z: source.z * factor };
}

export function dot(left: Vector, right: Vector): number {
  return left.x * right.x + left.y * right.y + left.z * right.z;
}

export function cross(left: Vector, right: Vector): Vector {
  return {
    x: left.y * right.z - left.z * right.y,
    y: left.z * right.x - left.x * right.z,
    z: left.x * right.y - left.y * right.x,
  };
}

export function measure_length(source: Vector): number {
  return Math.sqrt(dot(source, source));
}

export function normalize(source: Vector): Vector {
  return scale(source, 1 / measure_length(source));
}

/** Moves a point along a direction. */
export function advance(point: Vector, direction: Vector, range: number): Vector {
  return {
    x: point.x + direction.x * range,
    y: point.y + direction.y * range,
    z: point.z + direction.z * range,
  };
}

/** The mean of a list of points. */
export function find_middle(points: Vector[]): Vector {
  return scale(points.reduce(add), 1 / points.length);
}

export function reflect(direction: Vector, normal: Vector): Vector {
  return advance(direction, normal, -2 * dot(direction, normal));
}

/**
 * Bends a direction at a surface (Snell's law).
 * The normal must point against the direction. `ratio` is the index before / the index after.
 * Returns null when all of the light stays inside (total internal reflection).
 */
export function refract(direction: Vector, normal: Vector, ratio: number): Vector | null {
  const facing = -dot(direction, normal);
  const remainder = 1 - ratio * ratio * (1 - facing * facing);
  if (remainder < 0) return null;
  const push = ratio * facing - Math.sqrt(remainder);
  return advance(scale(direction, ratio), normal, push);
}

/** Part of the light that a clear surface reflects (Fresnel, mean of the two polarizations). */
export function find_reflectance(cos_before: number, cos_after: number, ratio: number): number {
  const parallel = (cos_before - ratio * cos_after) / (cos_before + ratio * cos_after);
  const crossed = (ratio * cos_before - cos_after) / (ratio * cos_before + cos_after);
  return (parallel * parallel + crossed * crossed) / 2;
}

/** Turns around the vertical axis. `angle` is in degrees. */
export function turn_vector(source: Vector, angle: number): Vector {
  const cosine = Math.cos((angle * Math.PI) / 180);
  const sine = Math.sin((angle * Math.PI) / 180);
  return make_vector(source.x * cosine + source.z * sine, source.y, source.z * cosine - source.x * sine);
}
