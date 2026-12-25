// Puts the files of the Design System page together in out/design_system/project.
// Run it after scripts/build.mjs. Usage: node scripts/design_system.mjs
import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { BUNDLE, LICENSE_NOTE } from "./bundle.mjs";
import { copy_files } from "./files.mjs";
import { REACT_GLOBALS } from "./react_globals.mjs";
import { write_tokens } from "./tokens.mjs";

const TARGET = "out/design_system/project";
const NAMESPACE = "Facet";
const DOCS = "https://glisse.kelvinzhang.ca/docs/components";
const ROOM = "Room";
/** Height of a preview, in px. A part that opens something above the room has its own height in the guide. */
const USUAL_HEIGHT = 320;

const groups = JSON.parse(readFileSync("examples/parts.json", "utf8"));
const parts = groups.flatMap(({ group, parts: members }) => members.map((part) => ({ ...part, group })));
const layout = readFileSync("design_system/preview.css", "utf8").trim();
/** A preview reads its modules from these global values. */
const GLOBALS = { facet: NAMESPACE, react: "React" };
const IMPORTS = /^import \{([^}]+)\} from "(facet|react)";$/gm;
const EXPORTS = /^export \{[^}]+\};$/gm;

rmSync("out/design_system", { recursive: true, force: true });
mkdirSync(`${TARGET}/components/lib`, { recursive: true });
write_tokens("styles/tokens.json", `${TARGET}/tokens.css`, "fonts");
copyFileSync("styles/tokens.json", `${TARGET}/tokens.json`);
copyFileSync("design_system/README.md", `${TARGET}/README.md`);
copyFileSync("fonts/OFL.txt", `${TARGET}/OFL.txt`);
copy_files(["commissioner.woff2"], "fonts", `${TARGET}/fonts`);
copyFileSync("styles/facet.css", `${TARGET}/components/bundle.css`);
copyFileSync("dist/index.d.ts", `${TARGET}/components/index.d.ts`);
copy_files(["react.production.min.js"], "node_modules/react/umd", `${TARGET}/components/lib`);
copy_files(["react-dom.production.min.js"], "node_modules/react-dom/umd", `${TARGET}/components/lib`);
_write_part("Cover", { "preview.html": readFileSync("design_system/cover.html", "utf8") });
await Promise.all([_write_bundle(), ...parts.map(_write_guide)]);

/** The page reads the names of the parts from line 1. */
async function _write_bundle() {
  const components = parts.map(({ name }) => ({ name }));
  const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: NAMESPACE, components })} */`;
  await build({
    ...BUNDLE,
    plugins: [...BUNDLE.plugins, REACT_GLOBALS],
    entryPoints: ["src/index.ts"],
    format: "iife",
    globalName: NAMESPACE,
    banner: { js: `${header}\n${LICENSE_NOTE}` },
    outfile: `${TARGET}/components/bundle.js`,
  });
}

async function _write_guide(part) {
  const code = readFileSync(`examples/${part.file}.tsx`, "utf8").trim();
  _write_part(part.name, { "README.md": _write_text(part, code), "preview.html": _write_page(part, await _compile_example(part.file)) });
}

async function _compile_example(file) {
  const { outputFiles } = await build({
    ...BUNDLE,
    entryPoints: [`examples/${file}.tsx`],
    external: Object.keys(GLOBALS),
    format: "esm",
    jsx: "transform",
    tsconfigRaw: {},
    minify: false,
    write: false,
  });
  const code = outputFiles[0].text.replace(IMPORTS, (_, names, module) => `const {${names}} = ${GLOBALS[module]};`).replace(EXPORTS, "");
  return `${code.trim()}\n\nReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Example));`;
}

/** Line 1 is a marker for the page. */
function _write_page({ name, group, height = USUAL_HEIGHT }, script) {
  return `<!-- @dsCard group="${group}" height=${height} -->
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${name}</title>
<style>
${layout}
</style>
</head>
<body>
<div id="root"></div>
<script>
${script}
</script>
</body>
</html>
`;
}

/** The first sentence of the guide is the summary of the part on the page. */
function _write_text({ name, file, lead, rules }, code) {
  const docs = name === ROOM ? [] : [`All props and examples: [${name} in the Glisse docs](${DOCS}/${file.replaceAll("_", "-")})`];
  return `${[lead, rules.map((rule) => `- ${rule}`).join("\n"), `\`\`\`tsx\n${code}\n\`\`\``, ...docs].join("\n\n")}\n`;
}

function _write_part(name, files) {
  mkdirSync(`${TARGET}/components/${name}`, { recursive: true });
  for (const [file, text] of Object.entries(files)) writeFileSync(`${TARGET}/components/${name}/${file}`, text);
}
