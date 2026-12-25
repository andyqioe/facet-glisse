#version 300 es
// Puts the finished picture on the page. A little noise hides the color steps.
precision highp float;
precision highp sampler2D;

uniform sampler2D picture;
uniform vec2 room_size;

in vec2 pixel;
out vec4 color;

vec3 encode_srgb(vec3 linear) {
  vec3 low = linear * 12.92;
  vec3 high = 1.055 * pow(max(linear, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(high, low, lessThanEqual(linear, vec3(0.0031308)));
}

// Interleaved gradient noise, by Jorge Jimenez (2014).
float make_noise(vec2 spot) {
  return fract(52.9829189 * fract(dot(spot, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 place = vec2(pixel.x, room_size.y - pixel.y) / room_size;
  float noise = (make_noise(gl_FragCoord.xy) - 0.5) / 255.0;
  color = vec4(encode_srgb(texture(picture, place).rgb) + noise, 1.0);
}
