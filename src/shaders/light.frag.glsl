#version 300 es
// cover: 0 at the outer ring, 1 at the edge ring, 2 in the core.
precision highp float;
precision highp int; // The usual precision has 16 bits on some phones. EXPONENT_BITS needs 32.

const float MAX_LIGHT = 4.0;
const uint EXPONENT_BITS = 0x7F800000u;

in vec3 light;
in vec2 edge;

out vec4 color;

// False for infinity and for a value that is not a number. A compiler cannot remove this test.
bool is_finite(float value) {
  return (floatBitsToUint(value) & EXPONENT_BITS) != EXPONENT_BITS;
}

void main() {
  float cover = smoothstep(0.0, 1.0, edge.x);
  float rim = 1.0 + edge.y * (1.0 - smoothstep(1.0, 2.0, edge.x));
  vec3 glow = light * cover * rim;
  // Some GPU drivers calculate bad values in a very thin triangle. One bad pixel makes a black square in the soft glow.
  if (!is_finite(glow.r + glow.g + glow.b)) discard;
  color = vec4(clamp(glow, 0.0, MAX_LIGHT), 0.0);
}
