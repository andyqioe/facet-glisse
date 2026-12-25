/** The colors of the room. They come from the CSS, so a page can paint the wall again. */

/** Red, green and blue as linear light, from 0 to 1. */
export type Color = [number, number, number];

const COLOR_NAMES = ["wall_cool", "wall_warm", "wall_lit", "plinth_top", "plinth_front", "plinth_side"] as const;

export type RoomColors = Record<(typeof COLOR_NAMES)[number], Color>;

export function read_colors(style: CSSStyleDeclaration): RoomColors {
  return Object.fromEntries(COLOR_NAMES.map((name) => [name, _read_color(style, name)])) as RoomColors;
}

export function dim_color(color: Color, share: number): Color {
  return color.map((channel) => channel * share) as Color;
}

/** facet.css registers each of these properties as a color. Thus the browser gives rgb(), in each case. */
function _read_color(style: CSSStyleDeclaration, name: string): Color {
  const channels = style.getPropertyValue(`--${name}`).match(/[\d.]+/g) ?? ["0", "0", "0"];
  return channels.slice(0, 3).map((channel) => _decode_srgb(Number(channel) / 255)) as Color;
}

function _decode_srgb(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
