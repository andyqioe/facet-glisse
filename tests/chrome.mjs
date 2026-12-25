/** Starts Chrome for the tests and for the speed check. The machine can be without a GPU. */
import { chromium } from "playwright-core";

const CHROME_PATH = process.env.CHROME ?? "/usr/bin/google-chrome";
const FLAGS = [
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
  "--allow-file-access-from-files",
];

export function launch_chrome() {
  return chromium.launch({ executablePath: CHROME_PATH, args: FLAGS });
}
