/** Tests the pages in Chrome. Usage: node scripts/build.mjs && node scripts/showcase.mjs && node --test tests/browser.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { BUNDLE } from "../scripts/bundle.mjs";
import { launch_chrome } from "./chrome.mjs";
import { fill_with_light, measure_labels } from "./labels.mjs";

const SHOWCASE = "out/showcase/index.html";
const TEST_PAGE = "tests/page.html";
const COMPUTER = { width: 1100, height: 700 };
const PHONE = { width: 390, height: 700 };
const MIN_CONTRAST = 4.5;
const SPLIT_COUNT = 3;
const REST_FRAMES = 20;

const parts = JSON.parse(readFileSync("examples/parts.json", "utf8")).flatMap((group) => group.parts);
const split_words = (name) => name.replace(/(?<=[a-z])(?=[A-Z])/g, " ");
const titles = { "/": "Facet", "/glass": "Set the glass", ...Object.fromEntries(parts.map(({ file, name }) => [`/parts/${file}`, split_words(name)])) };

let browser;

before(async () => {
  browser = await launch_chrome();
  await build({
    ...BUNDLE,
    entryPoints: ["tests/page.tsx"],
    alias: { facet: "./src/index.ts" },
    format: "iife",
    outfile: "out/tests/page.js",
  });
});

after(() => browser.close());

/** Counts the pictures that the page draws and copies on the GPU, and keeps the GPU contexts. */
function count_work() {
  window.draw_count = 0;
  window.contexts = [];
  for (const name of ["drawArrays", "drawElements", "texImage2D", "texSubImage2D"]) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...values) {
      window.draw_count += 1;
      return draw.apply(this, values);
    };
  }
  const open = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...settings) {
    const context = open.call(this, kind, ...settings);
    if (kind === "webgl2" && context) window.contexts.push(context);
    return context;
  };
}

function forbid_webgl() {
  const open = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...settings) {
    return kind.startsWith("webgl") ? null : open.call(this, kind, ...settings);
  };
}

async function open_page(file, { path = "", size = COMPUTER, motion = "no-preference", contrast = "no-preference" } = {}) {
  const page = await browser.newPage({ viewport: size, reducedMotion: motion, contrast });
  page.faults = [];
  page.on("pageerror", (error) => page.faults.push(String(error)));
  await page.addInitScript(count_work);
  await page.goto(`${pathToFileURL(resolve(file)).href}#${path}`);
  await wait_drawn(page);
  return page;
}

const read_frame = (page) => page.evaluate(() => Number(document.querySelector(".page .facet_room > canvas, #root > .facet_room > canvas").dataset.frame ?? 0));

const wait_drawn = (page) =>
  page.waitForFunction(() => document.querySelector(".page .facet_room > canvas, #root > .facet_room > canvas")?.dataset.frame > 0, null, { timeout: 30000 });

/** Resolves when the page draws nothing on the GPU for some frames. A slow computer has slow frames, thus it gets more time. */
function find_rest(rest_frames) {
  return new Promise((resolve_rest) => {
    let last_count = -1;
    let same_count = 0;
    const look = () => {
      same_count = window.draw_count === last_count ? same_count + 1 : 0;
      last_count = window.draw_count;
      if (same_count === rest_frames) return resolve_rest();
      requestAnimationFrame(look);
    };
    look();
  });
}

/** Waits until nothing moves. Gives the number of the picture that the room then shows. */
async function wait_still(page) {
  await page.evaluate(find_rest, REST_FRAMES);
  return read_frame(page);
}

/** The faults of one page: a control without a name, a part of an old page, or content that is wider than the window. */
function find_faults() {
  const is_named = (control) =>
    Boolean(control.getAttribute("aria-label") || control.getAttribute("aria-labelledby") || control.labels?.length || control.textContent.trim());
  const nameless = [...document.querySelectorAll("button, input, select, a, [role=switch]")].filter((control) => !is_named(control));
  const doubles = ["h1", ".site_bar", ".page"].filter((name) => document.querySelectorAll(name).length !== 1);
  const is_wide = document.documentElement.scrollWidth > innerWidth;
  return [...nameless.map((control) => control.outerHTML.slice(0, 120)), ...doubles, ...(is_wide ? ["The page is wider than the window."] : [])];
}

describe("the pages in Chrome", { concurrency: 3 }, () => {
  for (const [name, size] of Object.entries({ computer: COMPUTER, phone: PHONE })) {
    for (let split = 0; split < SPLIT_COUNT; split++) {
      const some_titles = Object.entries(titles).filter((_, i) => i % SPLIT_COUNT === split);

      test(`each page works on a ${name}, part ${split + 1}`, async () => {
        const page = await open_page(SHOWCASE, { size });
        for (const [path, title] of some_titles) {
          await page.evaluate((hash) => location.assign(hash), `#${path}`);
          await page.waitForFunction((text) => document.querySelector(".page h1").textContent === text, title);
          await wait_drawn(page);
          assert.deepEqual(await page.evaluate(find_faults), [], path);
          assert.deepEqual(page.faults, [], path);
        }
        await page.close();
      });
    }
  }

  test("a control moves the light, and a still page does not use the GPU", async () => {
    const page = await open_page(SHOWCASE, { path: "/parts/slider" });
    const first_frame = await wait_still(page);
    const slider = page.locator(".page").getByRole("slider");
    const first_value = Number(await slider.inputValue());
    await slider.focus();
    for (let i = 0; i < 5; i++) await slider.press("ArrowRight");
    assert.equal(Number(await slider.inputValue()), first_value + 5);
    const last_frame = await wait_still(page);
    assert.ok(last_frame > first_frame);
    const first_count = await page.evaluate(() => window.draw_count);
    await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => window.draw_count), first_count);
    await page.close();
  });

  test("the reader turns the crystal with the pointer", async () => {
    const page = await open_page(SHOWCASE, { path: "/parts/room" });
    const slider = page.locator(".page").getByRole("slider");
    const first_turn = Number(await slider.inputValue());
    const { x, y } = await page.locator(".page .facet_room").boundingBox();
    await page.mouse.move(x + 20, y + 20);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 20);
    await page.mouse.up();
    assert.equal(Number(await slider.inputValue()), first_turn + 40);
    await page.close();
  });

  test("with reduced motion, the room changes in one step", async () => {
    const page = await open_page(SHOWCASE, { path: "/parts/segmented_control", motion: "reduce" });
    const first_frame = await wait_still(page);
    await page.locator(".page .facet_room .lg-tab").first().click();
    assert.equal(await wait_still(page), first_frame + 1);
    await page.close();
  });

  test("a room that is out of sight sleeps, and it shows the new scene when it comes back", async () => {
    const page = await open_page(SHOWCASE, { path: "/parts/switch", size: { width: 1100, height: 420 } });
    const first_frame = await wait_still(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForSelector(".page .facet_room[data-glisse-refraction=off]");
    await page.evaluate(() => document.querySelector(".page .lg-switch").click());
    await page.waitForTimeout(400);
    assert.equal(await read_frame(page), first_frame);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction((frame) => document.querySelector(".page .facet_room > canvas").dataset.frame > frame, first_frame);
    await page.close();
  });

  test("the room comes back after the browser takes the GPU away", async () => {
    const page = await open_page(SHOWCASE, { path: "/parts/button" });
    const first_frame = await wait_still(page);
    await page.evaluate(() => window.contexts.forEach((context) => context.getExtension("WEBGL_lose_context")?.loseContext()));
    await page.locator(".page .lg-button[data-variant=filled]").click();
    await page.waitForFunction((frame) => document.querySelector(".page .facet_room > canvas").dataset.frame > frame + 1, first_frame, { timeout: 30000 });
    assert.deepEqual(page.faults, []);
    await page.close();
  });

  test("without WebGL2 the wall is flat, and the controls work", async () => {
    const page = await browser.newPage({ viewport: COMPUTER });
    const faults = [];
    page.on("pageerror", (error) => faults.push(String(error)));
    await page.addInitScript(forbid_webgl);
    await page.goto(`${pathToFileURL(resolve(SHOWCASE)).href}#/parts/stepper`);
    await page.locator(".page .lg-stepper button").last().click();
    await page.getByText("Turn: 40°").waitFor();
    const wall = await page.evaluate(() => {
      const canvas = document.querySelector(".page .facet_room > canvas");
      return [...canvas.getContext("2d").getImageData(4, 4, 1, 1).data];
    });
    assert.deepEqual(wall, [80, 72, 59, 255]);
    assert.deepEqual(faults, []);
    await page.close();
  });

  test("a new value of the glass goes to all pages", async () => {
    const page = await open_page(SHOWCASE, { path: "/glass" });
    const slider = page.getByRole("slider", { name: "Bend" });
    await slider.focus();
    await slider.press("ArrowRight");
    await page.evaluate(() => location.assign("#/parts/button"));
    const button = page.locator(".page .facet_room .lg-button").first();
    await button.waitFor();
    assert.equal(await button.evaluate((element) => getComputedStyle(element).getPropertyValue("--lg-glass-bend")), "2.9");
    await page.close();
  });

  for (const contrast of ["no-preference", "more"]) {
    test(`each label is easy to read in full light, contrast: ${contrast}`, async () => {
      const page = await open_page(TEST_PAGE, { contrast, motion: "reduce" });
      await fill_with_light(page);
      await wait_still(page);
      const labels = await measure_labels(page);
      assert.ok(labels.length > 12, `${labels.length} labels`);
      const weak_labels = labels.filter((label) => label.contrast < MIN_CONTRAST);
      assert.deepEqual(weak_labels, []);
      await page.close();
    });
  }
});
