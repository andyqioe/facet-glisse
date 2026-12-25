// The settings that all bundles share.
import { readFileSync } from "node:fs";
import { GLISSE_PATCH } from "./glisse_patch.mjs";

export const BUNDLE = {
  bundle: true,
  minify: true,
  target: "es2022",
  jsx: "automatic",
  loader: { ".glsl": "text" },
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  logLevel: "warning",
  plugins: [GLISSE_PATCH],
};

const GLISSE_LICENSE = readFileSync("node_modules/glisse/LICENSE", "utf8").trim();

/** The bundles contain Glisse. Its license says that its text must stay with each copy. */
export const LICENSE_NOTE = `/*\nFacet contains Glisse 1.0.2, https://github.com/0kzh/glisse\n\n${GLISSE_LICENSE}\n*/`;
