#version 300 es
// A rectangle that covers the crystal on the screen.
precision highp float;

uniform vec4 box; // left, top, right, bottom
uniform vec2 room_size;

out vec2 pixel;

void main() {
  vec2 place = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  pixel = mix(box.xy, box.zw, place);
  gl_Position = vec4(pixel / room_size * 2.0 - 1.0, 0.0, 1.0);
}
