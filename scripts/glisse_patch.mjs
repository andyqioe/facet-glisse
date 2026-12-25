// Glisse 1.0.2 copies a canvas to the GPU again for each frame, although the picture is the same.
// A room counts its pictures in `data-frame`. With this one change, Glisse copies only a new picture.
import { readFileSync } from "node:fs";

const OLD_ANSWER = "shot ?? media.currentTime : frame;";
const NEW_ANSWER = "shot ?? media.currentTime : media.dataset.frame ?? frame;";

/** A plugin for esbuild. It stops the build when the text of Glisse is not the text that it knows. */
export const GLISSE_PATCH = {
  name: "glisse_patch",
  setup(build) {
    build.onLoad({ filter: /[\\/]glisse[\\/]dist[\\/]index\.js$/ }, ({ path }) => {
      const parts = readFileSync(path, "utf8").split(OLD_ANSWER);
      if (parts.length !== 2) throw new Error("Glisse changed. Read scripts/glisse_patch.mjs again.");
      return { contents: parts.join(NEW_ANSWER), loader: "js" };
    });
  },
};
