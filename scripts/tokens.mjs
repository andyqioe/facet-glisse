// Makes CSS from the token file. The names and the shape are the same as in the Design System page.
import { readFileSync, writeFileSync } from "node:fs";

const NOT_FAMILIES = new Set(["name", "version", "color", "type"]);

/** `font_folder` is the way from the new style sheet to the fonts. */
export function write_tokens(source, target, font_folder) {
  const tokens = JSON.parse(readFileSync(source, "utf8"));
  const families = Object.keys(tokens).filter((key) => !NOT_FAMILIES.has(key));
  const blocks = [
    `/* ${tokens.name} — generated from tokens.json */`,
    ...tokens.type.fonts.map((font) => _write_font(font, font_folder)),
    _write_block(":root", [
      ...tokens.color.tokens.map(_write_token),
      ...families.flatMap((key) => tokens[key].tokens.map(_write_token)),
      ...Object.entries(tokens.type.families).map(([key, stack]) => `--font-${key}: ${stack};`),
    ]),
    ...tokens.type.groups.flatMap((group) => group.styles.map((style) => _write_style(style, group.family))),
  ];
  writeFileSync(target, `${blocks.join("\n\n")}\n`);
}

function _write_block(selector, lines) {
  return `${selector} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}`;
}

function _write_token({ name, value }) {
  return `--${name}: ${value};`;
}

function _write_font({ family, file, weight }, font_folder) {
  return _write_block("@font-face", [
    `font-family: "${family}";`,
    `src: url("${font_folder}/${file.split("/").pop()}") format("woff2");`,
    `font-weight: ${weight};`,
    "font-display: swap;",
  ]);
}

function _write_style({ name, fontSize, lineHeight, fontWeight, letterSpacing }, family) {
  return _write_block(`.${name}`, [
    `font-family: var(--font-${family});`,
    `font-size: ${fontSize};`,
    `line-height: ${lineHeight};`,
    `font-weight: ${fontWeight};`,
    ...(letterSpacing ? [`letter-spacing: ${letterSpacing};`] : []),
  ]);
}
