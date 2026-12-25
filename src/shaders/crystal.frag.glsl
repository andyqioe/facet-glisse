#version 300 es
// Follows the light back from the eye through the crystal, one ray for each sample.
// The planes are the crystal. A ray is inside between the last way in and the first way out.
precision highp float;
precision highp sampler2D;

const int MAX_PLANES = 32;
const int MAX_BOUNCES = 7;
const float FAR = 1e6;
// The crystal sees the wall and the plinth to these distances. Farther away, it sees the room.
const float WALL_RANGE = 4.2;  // crystal heights
const float SHELF_RANGE = 2.1; // crystal heights
const float DARK_RANGE = 0.5;  // crystal heights. It is not more than COPY_MARGIN of the renderer.
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const float POLISH = 0.8; // radius of the facet edges, px
const int SAMPLE_COUNT = 4;
const vec2 SAMPLES[SAMPLE_COUNT] = vec2[](vec2(-0.125, -0.375), vec2(0.375, -0.125), vec2(0.125, 0.375), vec2(-0.375, 0.125));

uniform vec4 planes[MAX_PLANES]; // normal, offset
uniform int plane_count;
uniform vec3 center;
uniform float unit;        // height of the crystal, px
uniform vec3 eye;
uniform float glass_index;
uniform float fire;
uniform vec3 sun;
uniform float power;       // brightness of the lamp
uniform float shelf_level; // y of the plinth top
uniform sampler2D backdrop;
uniform vec2 room_size;
uniform vec4 box;          // the part of the room that the crystal covers: left, top, right, bottom
uniform float density;     // device px for each CSS px

in vec2 pixel;
out vec4 color;

struct Hit {
  float range;
  int plane_id;
};

// ---------- the solid ----------

Hit find_exit(vec3 origin, vec3 direction, int skip) {
  Hit hit = Hit(FAR, 0);
  for (int id = 0; id < plane_count; id++) {
    float slope = dot(planes[id].xyz, direction);
    if (slope < 1e-5 || id == skip) continue;
    float range = (planes[id].w - dot(planes[id].xyz, origin)) / slope;
    if (range < hit.range) hit = Hit(range, id);
  }
  return hit;
}

Hit find_entry(vec3 origin, vec3 direction) {
  Hit hit = Hit(-FAR, 0);
  for (int id = 0; id < plane_count; id++) {
    float slope = dot(planes[id].xyz, direction);
    if (slope > -1e-5) continue;
    float range = (planes[id].w - dot(planes[id].xyz, origin)) / slope;
    if (range > hit.range) hit = Hit(range, id);
  }
  return hit;
}

// Real facet edges are a little round. They catch the light as thin bright lines.
vec3 find_normal(vec3 point, int plane_id) {
  vec3 normal = planes[plane_id].xyz;
  vec3 neighbor = normal;
  float nearest = FAR;
  for (int id = 0; id < plane_count; id++) {
    if (id == plane_id) continue;
    float turn = dot(planes[id].xyz, normal);
    float gap = (planes[id].w - dot(planes[id].xyz, point)) / sqrt(max(1.0 - turn * turn, 1e-4));
    if (gap > nearest) continue;
    nearest = gap;
    neighbor = planes[id].xyz;
  }
  return normalize(mix(normal, neighbor, 0.5 * smoothstep(POLISH, 0.0, nearest)));
}

// ---------- the room ----------

// What a ray sees when it goes away from the wall: a dim warm room and one bright window.
vec3 see_room(vec3 direction) {
  float height = -direction.y;
  vec3 floor_tone = vec3(0.022, 0.014, 0.008);
  vec3 side_tone = vec3(0.30, 0.205, 0.135);
  vec3 roof_tone = vec3(0.115, 0.09, 0.066);
  vec3 room = mix(floor_tone, side_tone * smoothstep(-0.9, 0.3, height), smoothstep(-0.34, -0.30, height));
  room = mix(room, roof_tone, smoothstep(0.50, 0.54, height));
  room *= 0.45 + 0.85 * smoothstep(-0.7, 0.9, direction.x);
  float door = smoothstep(0.17, 0.15, abs(direction.x + 0.42)) * smoothstep(0.34, 0.32, height);
  room *= 1.0 - 0.8 * door;

  vec3 facing = -sun;
  vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), facing));
  vec3 along = cross(facing, across);
  float ahead = dot(direction, facing);
  vec2 place = vec2(dot(direction, across), dot(direction, along)) / max(ahead, 1e-3);
  vec2 pane = smoothstep(vec2(0.62, 0.86), vec2(0.56, 0.80), abs(place));
  vec2 bars = smoothstep(vec2(0.012), vec2(0.035), abs(vec2(place.x, abs(place.y) - 0.27)));
  float window = pane.x * pane.y * bars.x * bars.y * step(0.0, ahead);
  float disc = smoothstep(0.9965, 0.9995, ahead);
  float halo = pow(max(ahead, 0.0), 6.0);
  vec3 daylight = vec3(0.88, 0.97, 1.0) * (window * 3.4 + halo * 0.5) + vec3(1.0, 0.97, 0.9) * disc * 40.0;
  return room + daylight * power;
}

vec2 project_point(vec3 point) {
  return eye.xy + (point.xy - eye.xy) * eye.z / max(eye.z - point.z, 1.0);
}

// Far from the crystal, the backdrop has no picture. There, the crystal sees the dark.
vec3 see_backdrop(vec3 point) {
  vec2 spot = project_point(point);
  vec2 gap = max(box.xy - spot, spot - box.zw) / unit;
  float light = 1.0 - smoothstep(DARK_RANGE - 0.03, DARK_RANGE, max(gap.x, gap.y));
  return textureLod(backdrop, clamp(spot / room_size, vec2(0.002), vec2(0.998)), 0.0).rgb * light;
}

// What a ray sees after it leaves the glass: the plinth, the wall or the room.
vec3 see_scene(vec3 point, vec3 direction) {
  vec3 world = point + center;
  float wall_range = direction.z < -1e-3 ? -world.z / direction.z : FAR;
  float shelf_range = direction.y > 1e-3 ? (shelf_level - world.y) / direction.y : FAR;
  bool is_on_shelf = shelf_range < min(wall_range, SHELF_RANGE * unit);
  if (is_on_shelf) return see_backdrop(world + direction * max(shelf_range, 0.0));
  if (wall_range < WALL_RANGE * unit) return see_backdrop(world + direction * wall_range);
  return see_room(direction);
}

// ---------- the light path ----------

float find_reflectance(float cos_before, float ratio) {
  float sin_after = ratio * ratio * (1.0 - cos_before * cos_before);
  if (sin_after >= 1.0) return 1.0;
  float cos_after = sqrt(1.0 - sin_after);
  float crossed = (ratio * cos_before - cos_after) / (ratio * cos_before + cos_after);
  float level = (cos_before - ratio * cos_after) / (cos_before + ratio * cos_after);
  return 0.5 * (crossed * crossed + level * level);
}

// Red, green and blue leave the glass at different angles.
vec3 see_colors(vec3 point, vec3 direction, vec3 normal) {
  vec3 red_way = refract(direction, -normal, glass_index - fire);
  vec3 green_way = refract(direction, -normal, glass_index);
  vec3 blue_way = refract(direction, -normal, glass_index + fire);
  vec3 seen = vec3(0.0);
  if (dot(red_way, red_way) > 0.0) seen.r = see_scene(point, red_way).r;
  if (dot(green_way, green_way) > 0.0) seen.g = see_scene(point, green_way).g;
  if (dot(blue_way, blue_way) > 0.0) seen.b = see_scene(point, blue_way).b;
  return seen;
}

vec3 follow_light(vec3 point, vec3 direction, int plane_id) {
  vec3 seen = vec3(0.0);
  float strength = 1.0;
  for (int bounce = 0; bounce < MAX_BOUNCES; bounce++) {
    Hit hit = find_exit(point, direction, plane_id);
    point += direction * max(hit.range, 0.0);
    plane_id = hit.plane_id;
    vec3 normal = find_normal(point, plane_id);
    float kept = find_reflectance(abs(dot(direction, normal)), glass_index);
    seen += see_colors(point, direction, normal) * strength * (1.0 - kept);
    strength *= kept * 0.985;
    if (strength < 0.03) break;
    direction = reflect(direction, planes[plane_id].xyz);
  }
  return seen + strength * vec3(0.10, 0.10, 0.095);
}

// Very bright light loses its color, as it does in the eye.
vec3 soften_highlights(vec3 light) {
  light = mix(light, vec3(dot(light, LUMA)), 0.45 * smoothstep(0.6, 2.0, max(light.r, max(light.g, light.b))));
  vec3 over = max(light - 0.7, vec3(0.0));
  return min(light, vec3(0.7)) + 0.3 * (1.0 - exp(-over / 0.3));
}

// The outline is where the way in and the way out meet. The slopes give the distance in px.
float find_cover(Hit entry, Hit leave, vec3 direction) {
  vec3 entry_normal = planes[entry.plane_id].xyz;
  vec3 leave_normal = planes[leave.plane_id].xyz;
  vec2 slope = entry_normal.xy / dot(entry_normal, direction) - leave_normal.xy / dot(leave_normal, direction);
  float gap = (leave.range - entry.range) / max(length(slope), 1e-4);
  return clamp(gap * density + 0.5, 0.0, 1.0);
}

// One ray. The result has the color times the cover, and the cover.
vec4 trace_ray(vec2 place) {
  vec3 screen_point = vec3(place, 0.0);
  vec3 direction = normalize(screen_point - eye);
  vec3 origin = screen_point - center;
  Hit entry = find_entry(origin, direction);
  Hit leave = find_exit(origin, direction, -1);
  float cover = find_cover(entry, leave, direction);
  if (cover <= 0.0) return vec4(0.0);

  vec3 point = origin + direction * entry.range;
  vec3 normal = find_normal(point, entry.plane_id);
  float mirrored = find_reflectance(-dot(direction, normal), 1.0 / glass_index);
  vec3 inside = refract(direction, normal, 1.0 / glass_index);
  vec3 through = follow_light(point, inside, entry.plane_id) * (1.0 - mirrored) * vec3(0.965, 0.995, 1.0);
  vec3 mirror = see_room(reflect(direction, normal)) * mirrored;
  return vec4(soften_highlights(through + mirror), 1.0) * cover;
}

void main() {
  color = vec4(0.0);
  for (int id = 0; id < SAMPLE_COUNT; id++) color += trace_ray(pixel + SAMPLES[id] / density);
  color /= float(SAMPLE_COUNT);
}
