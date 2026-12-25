/** The values of the glass that the reader can change. The first values are those of the tokens. */

import TOKENS from "../styles/tokens.json";

export type Glass = { bend: number; dispersion: number; frost: number; gain: number; corner: Corner };

/** The values of `corner-shape` in CSS. */
export enum Corner {
  ROUND = "round",
  SQUIRCLE = "squircle",
  CUT = "bevel",
}

export const FIRST_GLASS: Glass = {
  bend: _read_value("bend"),
  dispersion: _read_value("dispersion"),
  frost: _read_value("frost"),
  gain: _read_value("gain"),
  corner: Corner.ROUND,
};

/** The CSS that gives these values to a page. */
export function list_tokens({ bend, dispersion, frost, gain, corner }: Glass): [string, string][] {
  return [
    ["--bend", String(bend)],
    ["--dispersion", String(dispersion)],
    ["--frost", `${frost}px`],
    ["--gain", String(gain)],
    ["--corner_shape", corner],
  ];
}

export function read_corner(value: string): Corner {
  const corner = Object.values(Corner).find((each) => each === value);
  if (!corner) throw new Error(`Unknown corner: ${value}`);
  return corner;
}

function _read_value(name: string): number {
  const token = TOKENS.glass.tokens.find((each) => each.name === name);
  if (!token) throw new Error(`Unknown token: ${name}`);
  return parseFloat(token.value);
}
