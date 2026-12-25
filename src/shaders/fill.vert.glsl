#version 300 es
// One triangle that covers the full target. pixel is in CSS px from the top left corner.
precision highp float;

uniform vec2 room_size;

out vec2 pixel;

void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  pixel = (corner * 0.5 + 0.5) * room_size;
  gl_Position = vec4(corner, 0.0, 1.0);
}
