/** The guide of each part. The Design System page uses the same text. */

import GROUPS from "../examples/parts.json";

export type Part = {
  name: string;
  /** Name of the file with its example, without the end. */
  file: string;
  /** What the part does, in one or two sentences. */
  lead: string;
  rules: string[];
  /** The props of these components are on the page of the part. Without it, only those of the part. */
  types?: string[];
};

export const PART_GROUPS: { group: string; parts: Part[] }[] = GROUPS;

/** "TabBar" becomes "Tab Bar". */
export function write_label(part: Part): string {
  return part.name.replace(/(?<=[a-z])(?=[A-Z])/g, " ");
}

export function find_address(part: Part): string {
  return `/parts/${part.file}`;
}
