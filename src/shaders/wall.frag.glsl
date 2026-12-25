#version 300 es
// The painted wall. The light map adds the shards.
precision highp float;
precision highp sampler2D; // The usual precision stops at 2.0 on some phones. The light is brighter.

const float PAINT_SIZE = 256.0;

uniform sampler2D light_map;
uniform sampler2D paint;
uniform vec2 room_size;
uniform vec3 wall_cool;
uniform vec3 wall_warm;
uniform vec3 wall_lit;
uniform vec3 sun;
uniform float exposure;

in vec2 pixel;
out vec4 color;

// Light that goes around the room before it gets to the wall. It has no sharp edges.
vec3 find_glow() {
  vec2 place = pixel / room_size;
  vec3 near = textureLod(light_map, place, 4.5).rgb;
  vec3 far = textureLod(light_map, place, 6.0).rgb;
  return near * 0.05 + far * 0.10;
}

void main() {
  vec3 light = textureLod(light_map, pixel / room_size, 0.0).rgb;
  vec3 grain = texture(paint, pixel / PAINT_SIZE).rgb * 2.0 - 1.0;
  float relief = dot(grain.xy, -normalize(sun.xy));

  float drift = 0.5 + 0.5 * sin(pixel.x * 0.0021 - pixel.y * 0.0013 - 0.9);
  vec3 shade = mix(wall_cool, wall_warm, drift) * (1.0 + relief * 0.05 + grain.z * 0.03);
  vec3 energy = (light * (1.0 + relief * 0.24) + find_glow()) * exposure;
  color = vec4(shade + (wall_lit - shade) * (1.0 - exp(-energy)), 1.0);
}
