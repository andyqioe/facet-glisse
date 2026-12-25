import { copyFileSync, mkdirSync } from "node:fs";

export const FONT_FILES = ["commissioner.woff2", "OFL.txt"];

/** Copies files with these names from one folder to another. It makes the new folder. */
export function copy_files(names, source, target) {
  mkdirSync(target, { recursive: true });
  for (const name of names) copyFileSync(`${source}/${name}`, `${target}/${name}`);
}
