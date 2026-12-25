/** The address of a page is after the # in the address of the site. */

import { useSyncExternalStore } from "react";

const HOME = "/";

export function use_path(): string {
  return useSyncExternalStore(_watch_hash, _read_path);
}

/** Makes the href for a link to a page. */
export function link_to(path: string): string {
  return `#${path}`;
}

function _watch_hash(notify: () => void): () => void {
  addEventListener("hashchange", notify);
  return () => removeEventListener("hashchange", notify);
}

function _read_path(): string {
  return location.hash.slice(1) || HOME;
}
