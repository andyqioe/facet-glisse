/** Measures the contrast of each label on the glass, when the wall behind the glass is in full light. */

const FULL_LIGHT = `:root {
  --wall_cool: var(--wall_lit); --wall_warm: var(--wall_lit);
  --plinth_top: var(--wall_lit); --plinth_front: var(--wall_lit); --plinth_side: var(--wall_lit);
}`;
const NO_TEXT = "#parts *, #parts *::placeholder { color: transparent !important; transition: none !important; animation: none !important; }";
const NOON_ABOVE = { side: 80, height: 80 };

/** Makes the wall and the plinth as bright as the brightest shard. */
export async function fill_with_light(page) {
  await page.addStyleTag({ content: FULL_LIGHT });
  await page.evaluate((lamp) => window.set_lamp(lamp), NOON_ABOVE);
}

export async function measure_labels(page) {
  const labels = await page.evaluate(_find_labels);
  await page.addStyleTag({ content: NO_TEXT });
  await page.waitForTimeout(300);
  const picture = await page.screenshot();
  return page.evaluate(_compare_labels, { picture: picture.toString("base64"), labels });
}

/**
 * Runs in the page. A label is text that the reader can see, and that is not on a control that is off.
 * Glisse draws the selected tab two times: the reader sees the one that is hidden for a screen reader.
 */
function _find_labels() {
  const SKIP = "option, :disabled, .lg-stepper-value, .lg-segmented [aria-hidden=true], .lg-tab-copy:not(.lg-tab-lensed > [data-selected])";
  const is_shown = (element) => element.checkVisibility({ checkOpacity: true }) && !/, 0\)$|\/ 0\)$/.test(getComputedStyle(element).color);
  const labels = [];
  const walker = document.createTreeWalker(document.getElementById("parts"), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    const text = walker.currentNode.data.trim();
    if (!text || element.closest(SKIP) || !is_shown(element)) continue;
    const range = document.createRange();
    range.selectNode(walker.currentNode);
    const { x, y, width, height } = range.getBoundingClientRect();
    if (width > 2) labels.push({ text, color: getComputedStyle(element).color, x, y, width, height });
  }
  for (const field of document.querySelectorAll("#parts input:not([type=range], [type=checkbox], [type=radio])")) {
    const { x, y, width, height } = field.getBoundingClientRect();
    labels.push({ text: field.getAttribute("aria-label"), color: getComputedStyle(field).color, x, y: y + 8, width: width / 2, height: height - 16 });
  }
  return labels;
}

/** Runs in the page. The px with the least contrast behind a label gives the contrast of the label. */
async function _compare_labels({ picture, labels }) {
  const image = new Image();
  image.src = `data:image/png;base64,${picture}`;
  await image.decode();
  const pen = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true });
  pen.drawImage(image, 0, 0);
  const decode = (value) => (value <= 10.31 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  const measure_luminance = ([red, green, blue]) => 0.2126 * decode(red) + 0.7152 * decode(green) + 0.0722 * decode(blue);
  const read_ink = (color) => {
    const [red, green, blue, alpha = 1] = color.match(/[\d.]+/g).map(Number);
    const step = color.startsWith("color(") ? 255 : 1;
    return { rgb: [red * step, green * step, blue * step], alpha };
  };
  return labels.map(({ text, color, x, y, width, height }) => {
    const { rgb, alpha } = read_ink(color);
    const { data } = pen.getImageData(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    let contrast = Infinity;
    for (let i = 0; i < data.length; i += 4) {
      const ground = [data[i], data[i + 1], data[i + 2]];
      const ink = ground.map((channel, j) => channel * (1 - alpha) + rgb[j] * alpha);
      const [low, high] = [measure_luminance(ground), measure_luminance(ink)].sort((left, right) => left - right);
      contrast = Math.min(contrast, (high + 0.05) / (low + 0.05));
    }
    return { text, contrast: Math.round(contrast * 100) / 100 };
  });
}
