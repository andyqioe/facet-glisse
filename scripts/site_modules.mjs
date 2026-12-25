// Two modules that the build of the showcase makes: the examples with their code, and the props of each part.
import { readFileSync } from "node:fs";
import { read_props } from "./props.mjs";

const PARTS = JSON.parse(readFileSync("examples/parts.json", "utf8")).flatMap(({ parts }) => parts);

const WRITERS = { "facet:examples": _write_examples, "facet:props": _write_props };

/** A plugin for esbuild. */
export const SITE_MODULES = {
  name: "site_modules",
  setup(build) {
    build.onResolve({ filter: /^facet:/ }, ({ path }) => ({ path, namespace: "site" }));
    build.onLoad({ filter: /.*/, namespace: "site" }, ({ path }) => ({
      contents: WRITERS[path](),
      loader: "js",
      resolveDir: process.cwd(),
    }));
  },
};

function _write_examples() {
  const imports = PARTS.map(({ name, file }) => `import ${name} from "./examples/${file}.tsx";`);
  const entries = PARTS.map(({ name, file }) => `${file}: { Example: ${name}, code: ${JSON.stringify(_read_code(file))} },`);
  return [...imports, "export const EXAMPLES = {", ...entries, "};"].join("\n");
}

function _read_code(file) {
  return readFileSync(`examples/${file}.tsx`, "utf8").trim();
}

function _write_props() {
  const names = PARTS.flatMap(({ name, types }) => types ?? [name]);
  return `export const PROPS = ${JSON.stringify(read_props(names))};`;
}
