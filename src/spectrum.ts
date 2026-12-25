/** Splits white light into a few color samples. The sum of all samples is white again. */

export const COLOR_COUNT = 8;

type Band = { peak: number; width: number };

/** Position 0 is red, position 1 is violet. */
const RED_BAND: Band = { peak: 0.1, width: 0.24 };
const GREEN_BAND: Band = { peak: 0.47, width: 0.2 };
const BLUE_BAND: Band = { peak: 0.86, width: 0.22 };

export function split_white(): Float32Array {
  const bands = [RED_BAND, GREEN_BAND, BLUE_BAND];
  const columns = bands.map(_sample_band);
  const tints = new Float32Array(COLOR_COUNT * 3);
  for (let index = 0; index < tints.length; index++) tints[index] = columns[index % 3][Math.floor(index / 3)];
  return tints;
}

function _sample_band(band: Band): number[] {
  const samples = Array.from({ length: COLOR_COUNT }, (_, index) => {
    const place = (index + 0.5) / COLOR_COUNT;
    return Math.exp(-(((place - band.peak) / band.width) ** 2));
  });
  const total = samples.reduce((sum, sample) => sum + sample, 0);
  return samples.map((sample) => sample / total);
}
