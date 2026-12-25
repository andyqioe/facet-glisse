/** Makes the relief of the wall paint: small soft bumps, as a roller leaves them. */

import type { Gl } from "./gl.ts";

/** One texel is one CSS px. The texture repeats without a seam. */
const SIZE = 256;
const FINE_BLUR = 1;
const COARSE_BLUR = 3;
const SLOPE_GAIN = 420;
const TONE_GAIN = 300;
const SEED = 7;
const NOISE_FACTOR = 1664525;
const NOISE_STEP = 1013904223;
const LARGEST = 0xffffffff;

export function create_paint(gl: Gl): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, _draw_relief());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return texture;
}

function _draw_relief(): Uint8Array {
  const noise = _make_noise();
  const fine = _blur(noise, FINE_BLUR);
  const coarse = _blur(noise, COARSE_BLUR);
  const height = fine.map((value, index) => value - coarse[index]);
  const texels = new Uint8Array(SIZE * SIZE * 4);
  for (let index = 0; index < height.length; index++) {
    const x = index % SIZE;
    const y = Math.floor(index / SIZE);
    const slope_x = height[_wrap(x + 1, y)] - height[_wrap(x - 1, y)];
    const slope_y = height[_wrap(x, y + 1)] - height[_wrap(x, y - 1)];
    texels[index * 4] = _to_byte(slope_x * SLOPE_GAIN);
    texels[index * 4 + 1] = _to_byte(slope_y * SLOPE_GAIN);
    texels[index * 4 + 2] = _to_byte(height[index] * TONE_GAIN);
    texels[index * 4 + 3] = 255;
  }
  return texels;
}

/** The numbers look random, but they are the same each time. Thus the wall is the same after each start. */
function _make_noise(): Float32Array {
  let state = SEED;
  return new Float32Array(SIZE * SIZE).map(() => {
    state = (Math.imul(state, NOISE_FACTOR) + NOISE_STEP) >>> 0;
    return state / LARGEST - 0.5;
  });
}

function _blur(source: Float32Array, radius: number): Float32Array {
  const across = _blur_line(source, radius, (x, y, step) => _wrap(x + step, y));
  return _blur_line(across, radius, (x, y, step) => _wrap(x, y + step));
}

function _blur_line(
  source: Float32Array,
  radius: number,
  locate: (x: number, y: number, step: number) => number,
): Float32Array {
  return source.map((_, index) => {
    const x = index % SIZE;
    const y = Math.floor(index / SIZE);
    let sum = 0;
    for (let step = -radius; step <= radius; step++) sum += source[locate(x, y, step)];
    return sum / (2 * radius + 1);
  });
}

function _wrap(x: number, y: number): number {
  return ((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE);
}

function _to_byte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(128 + value)));
}
