// Builds the library. Usage: node scripts/build.mjs
//   dist/facet.js     the library as a module: Glisse and the room
//   dist/facet.css    the tokens and the styles
//   dist/index.d.ts   the types
import { build } from "esbuild";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { copy_files, FONT_FILES } from "./files.mjs";
import { BUNDLE, LICENSE_NOTE } from "./bundle.mjs";
import { write_tokens } from "./tokens.mjs";
import { write_types } from "./types.mjs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");

await build({
  ...BUNDLE,
  entryPoints: ["src/index.ts"],
  format: "esm",
  external: ["react", "react-dom", "react/jsx-runtime"],
  banner: { js: LICENSE_NOTE },
  outfile: "dist/facet.js",
});

write_types("dist/index.d.ts");
write_tokens("styles/tokens.json", "dist/facet.css", "fonts");
writeFileSync("dist/facet.css", readFileSync("styles/facet.css"), { flag: "a" });
copy_files(FONT_FILES, "fonts", "dist/fonts");
