// Builds the showcase into out/showcase. Run it after scripts/build.mjs. Usage: node scripts/showcase.mjs
import { build } from "esbuild";
import { rmSync } from "node:fs";
import { BUNDLE, LICENSE_NOTE } from "./bundle.mjs";
import { copy_files, FONT_FILES } from "./files.mjs";
import { SITE_MODULES } from "./site_modules.mjs";

const TARGET = "out/showcase";

rmSync(TARGET, { recursive: true, force: true });
await build({
  ...BUNDLE,
  plugins: [...BUNDLE.plugins, SITE_MODULES],
  alias: { facet: "./src/index.ts" },
  entryPoints: ["showcase/main.tsx"],
  format: "iife",
  banner: { js: LICENSE_NOTE },
  outfile: `${TARGET}/showcase.js`,
});
copy_files(["index.html", "showcase.css"], "showcase", TARGET);
copy_files(["facet.css"], "dist", TARGET);
copy_files(FONT_FILES, "dist/fonts", `${TARGET}/fonts`);
