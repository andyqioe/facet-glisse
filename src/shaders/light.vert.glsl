#version 300 es
// Draws one patch of light. Each instance is one color of the spectrum.
precision highp float;

const int MAX_COLORS = 8;

in vec2 red_point;
in vec2 blue_point;
in vec2 shift;
in vec3 look; // cover, strength, rim

uniform vec2 receiver_size;
uniform int color_count;
uniform vec3 tints[MAX_COLORS];

out vec3 light;
out vec2 edge;

void main() {
  float spread = (float(gl_InstanceID) + 0.5) / float(color_count);
  vec2 spot = mix(red_point, blue_point, spread) + shift;
  light = tints[gl_InstanceID] * look.y;
  edge = look.xz;
  gl_Position = vec4(spot / receiver_size * 2.0 - 1.0, 0.0, 1.0);
}
