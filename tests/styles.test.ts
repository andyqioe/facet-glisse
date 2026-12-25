import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Token = { name: string; value: string; usage: string };
type Rgb = [number, number, number];

const tokens = JSON.parse(readFileSync("styles/tokens.json", "utf8"));
const styles = readFileSync("styles/facet.css", "utf8");
const site_styles = readFileSync("showcase/showcase.css", "utf8");
const glisse = readFileSync("node_modules/glisse/dist/index.js", "utf8") + readFileSync("node_modules/glisse/dist/styles.css", "utf8");
const all_tokens: Token[] = Object.values(tokens).flatMap((family) => (family as { tokens?: Token[] }).tokens ?? []);
const WHITE: Rgb = [255, 255, 255];
const MIN_CONTRAST = 4.5;

function read_token(name: string): string {
  const token = all_tokens.find((each) => each.name === name);
  assert.ok(token, name);
  return token.value;
}

/** Reads "#241a10" and "rgba(82, 70, 54, 0.36)". */
function read_color(name: string): { rgb: Rgb; alpha: number } {
  const value = read_token(name);
  const [red, green, blue, alpha = 1] = value.startsWith("#")
    ? [1, 3, 5].map((start) => Number.parseInt(value.slice(start, start + 2), 16))
    : (value.match(/[\d.]+/g) as string[]).map(Number);
  return { rgb: [red, green, blue], alpha };
}

function measure_luminance(rgb: Rgb): number {
  const [red, green, blue] = rgb.map((channel) => channel / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function measure_contrast(first: Rgb, second: Rgb): number {
  const [low, high] = [first, second].map(measure_luminance).sort((left, right) => left - right);
  return (high + 0.05) / (low + 0.05);
}

/** Glisse first makes the picture darker by the gain, and then mixes the tint into it. */
function look_through(behind: Rgb, tint_name: string): Rgb {
  const { rgb, alpha } = read_color(tint_name);
  const gain = Number(read_token("gain"));
  return behind.map((channel, i) => channel * gain * (1 - alpha) + rgb[i] * alpha) as Rgb;
}

const list_names = (text: string, pattern: RegExp) => [...new Set([...text.matchAll(pattern)].map(([, name]) => name))];

test("each token has a snake_case name of three words or less, and a usage note", () => {
  for (const { name, usage } of all_tokens) {
    assert.match(name, /^[a-z]+(_[a-z]+){0,2}$/);
    assert.ok(usage.length > 10, name);
  }
  assert.equal(new Set(all_tokens.map((token) => token.name)).size, all_tokens.length);
});

test("Glisse knows each property and each class that the theme uses", () => {
  const css = styles.replaceAll(/\/\*[\s\S]*?\*\//g, "") + site_styles.replaceAll(/\/\*[\s\S]*?\*\//g, "");
  const names = [...list_names(css, /(--lg-[a-z-]+)/g), ...list_names(css, /\.(lg-[a-z-]+)/g), ...list_names(css, /\[(data-(?:lifted|selected|destructive|focus-ring|mobile|state|variant|rim))/g)];
  assert.ok(names.length > 30);
  assert.deepEqual(names.filter((name) => !glisse.includes(name)), []);
});

test("the numbers of the glass are plain numbers, because Glisse cannot read a calc()", () => {
  const values = [...styles.matchAll(/--lg-(?:glass-bend|glass-dispersion|gain|field-gain|saturate|field-saturate|rim-shine|field-shine|blur): ([^;]+);/g)];
  assert.ok(values.length >= 9);
  for (const [line, value] of values) assert.match(value, /^(var\(--\w+\)|[\d.]+)$/, line);
});

test("the styles use only tokens that exist, and copy no value of a token", () => {
  const css = styles + site_styles;
  const known = new Set([...all_tokens.map(({ name }) => name), ...list_names(css, /--([\w-]+):/g), "font-text", "font-code"]);
  const used = list_names(css, /var\(--(?!lg-)([\w-]+)/g);
  assert.deepEqual(used.filter((name) => !known.has(name)), []);
  assert.deepEqual(tokens.color.tokens.filter(({ value }: Token) => css.includes(value)), []);
});

test("the marks in the pictures have the color umber", () => {
  const colors = list_names(styles, /stroke='%23([0-9a-f]{6})'/g);
  assert.deepEqual(colors, [read_token("umber").slice(1)]);
});

test("text has a contrast of 4.5 to 1 or more on each ground", () => {
  const PAIRS = {
    wall_cool: ["ivory", "ivory_soft", "blue_fringe"],
    wall_warm: ["ivory"],
    wall_deep: ["ivory", "ivory_soft", "blue_fringe", "gold", "ember_soft"],
    gold: ["umber"],
    ivory: ["umber"],
  };
  for (const [ground, names] of Object.entries(PAIRS)) {
    for (const name of names) {
      const contrast = measure_contrast(read_color(name).rgb, read_color(ground).rgb);
      assert.ok(contrast >= MIN_CONTRAST, `${name} on ${ground}: ${contrast}`);
    }
  }
});

test("a label on glass is easy to read, also above pure white light", () => {
  const ivory = read_color("ivory").rgb;
  for (const tint_name of ["smoke", "smoke_deep"]) {
    const contrast = measure_contrast(ivory, look_through(WHITE, tint_name));
    assert.ok(contrast >= MIN_CONTRAST, `${tint_name}: ${contrast}`);
  }
});
