// Takes the pictures for README.md from out/showcase. Run it after npm run build.
// Usage: node scripts/screenshots.mjs [name]...   Without a name, it takes all pictures.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { launch_chrome } from "../tests/chrome.mjs";

const TARGET = "screenshots";
const SITE = pathToFileURL(resolve("out/showcase/index.html")).href;
const COMPUTER = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 780 };
const ROOM = ".page .facet_room";
const DENSITY = 2;
const QUALITY = 86;
/** The crystal and the parts move for about one second. A computer without a GPU needs more time. */
const REST_MS = 3000;

const press = (name) => (page) => page.locator(ROOM).getByRole("button", { name }).click();

/** Each picture shows the full window, or only the element `area`. `act` opens something first. */
const SHOTS = {
  start: { path: "/" },
  glass: { path: "/glass" },
  dialog: { path: "/parts/dialog", act: press("Turn off the lamp") },
  sheet: { path: "/parts/sheet", act: press("Set the light") },
  button: { path: "/parts/button", area: ROOM },
  menu: { path: "/parts/menu", area: ROOM, act: press("Crystal") },
  toolbar: { path: "/parts/toolbar", area: ROOM },
  switch: { path: "/parts/switch", area: ROOM },
  segmented_control: { path: "/parts/segmented_control", area: ROOM },
  slider: { path: "/parts/slider", area: ROOM },
  tab_bar: { path: "/parts/tab_bar", area: ROOM },
  sidebar: { path: "/parts/sidebar", area: ROOM },
  phone_start: { path: "/", size: PHONE },
  phone_pages: { path: "/", size: PHONE, act: (page) => page.getByRole("button", { name: "Toggle Sidebar" }).click() },
  phone_part: { path: "/parts/room", size: PHONE },
};

async function take_shot(browser, name) {
  const { path, size = COMPUTER, area, act } = SHOTS[name];
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: DENSITY, hasTouch: size === PHONE });
  await page.goto(`${SITE}#${path}`);
  await page.waitForTimeout(REST_MS);
  await act?.(page);
  if (act) await page.waitForTimeout(REST_MS);
  const clip = area && (await page.locator(area).boundingBox());
  await page.screenshot({ path: `${TARGET}/${name}.jpg`, quality: QUALITY, clip });
  await page.close();
}

const names = process.argv.slice(2);
const browser = await launch_chrome();
mkdirSync(TARGET, { recursive: true });
for (const name of names.length > 0 ? names : Object.keys(SHOTS)) await take_shot(browser, name);
await browser.close();
