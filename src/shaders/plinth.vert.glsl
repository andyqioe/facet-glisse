#version 300 es
// Projects the plinth faces through the eye onto the wall plane.
precision highp float;

in vec3 corner;
in vec2 place;
in vec3 tone;

uniform vec3 eye;
uniform vec2 room_size;

out vec2 top_place;
out vec3 face_tone;

void main() {
  float depth = (eye.z - corner.z) / eye.z;
  vec2 screen = eye.xy + (corner.xy - eye.xy) / depth;
  vec2 clip = screen / room_size * 2.0 - 1.0;
  top_place = place;
  face_tone = tone;
  gl_Position = vec4(clip * depth, 0.0, depth);
}
