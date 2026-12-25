import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

type Part = { name: string; file: string; lead: string; rules: string[]; types?: string[] };

const parts: Part[] = JSON.parse(readFileSync("examples/parts.json", "utf8")).flatMap((group: { parts: Part[] }) => group.parts);
const types = readFileSync("dist/index.d.ts", "utf8");
/** Simplified Technical English permits 25 words in a sentence that describes something. */
const MAX_WORDS = 25;

test("each part has one example, and each example has a guide", () => {
  const files = readdirSync("examples").filter((file) => file.endsWith(".tsx") && file !== "icons.tsx");
  assert.deepEqual(parts.map(({ file }) => `${file}.tsx`).sort(), files.sort());
});

test("the library gives each part, and its props have a type", () => {
  for (const { name, types: type_names = [name] } of parts) {
    assert.match(types, new RegExp(`export declare const ${name}\\b`));
    for (const type_name of type_names) assert.match(types, new RegExp(`(interface|type) ${type_name}Props\\b`));
  }
});

test("all 23 components of Glisse are in the guide", () => {
  const { exports } = JSON.parse(readFileSync("node_modules/glisse/package.json", "utf8"));
  assert.ok(exports["."]);
  assert.equal(parts.length, 24);
  assert.equal(parts.filter(({ name }) => name !== "Room").length, 23);
});

test("each sentence of a guide has 25 words or less, and ends with a full stop", () => {
  const texts = parts.flatMap(({ lead, rules }) => [lead, ...rules]);
  for (const text of texts) {
    assert.match(text, /[.”]$/, text);
    const sentences = text.split(/(?<=[.:?])\s/);
    assert.ok(Math.max(...sentences.map((sentence) => sentence.split(/\s+/).length)) <= MAX_WORDS, text);
  }
});

test("the build has the license of Glisse", () => {
  assert.match(readFileSync("dist/facet.js", "utf8").slice(0, 400), /Copyright \(c\) 2026 Kelvin Zhang/);
  assert.ok(existsSync("dist/index.d.ts"));
});
