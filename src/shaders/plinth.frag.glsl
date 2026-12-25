#version 300 es
// The plinth. Its top has a light map of its own, because the crystal stands on it.
precision highp float;
precision highp sampler2D; // The usual precision stops at 2.0 on some phones. The light is brighter.

const float NEAR_SHARE = 0.14;
const float FAR_SHARE = 0.30;

uniform sampler2D top_light;
uniform vec3 wall_lit;
uniform float exposure;

in vec2 top_place;
in vec3 face_tone;
out vec4 color;

// The patches, and the light that goes around between the crystal and the top.
vec3 find_energy() {
  vec3 near = textureLod(top_light, top_place, 4.0).rgb;
  vec3 far = textureLod(top_light, top_place, 5.5).rgb;
  return textureLod(top_light, top_place, 0.0).rgb + near * NEAR_SHARE + far * FAR_SHARE;
}

void main() {
  bool is_top = top_place.x >= 0.0;
  vec3 energy = is_top ? find_energy() * exposure : vec3(0.0);
  color = vec4(face_tone + (wall_lit - face_tone) * (1.0 - exp(-energy)), 1.0);
}
