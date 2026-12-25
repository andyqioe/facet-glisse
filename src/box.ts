/** Rectangles on the screen, in CSS px. */

export type Box = { left: number; top: number; right: number; bottom: number };

/** The part that the two boxes have in common. It is empty when they do not touch. */
export function overlap_boxes(first: Box, second: Box): Box {
  return {
    left: Math.max(first.left, second.left),
    top: Math.max(first.top, second.top),
    right: Math.min(first.right, second.right),
    bottom: Math.min(first.bottom, second.bottom),
  };
}

export function grow_box({ left, top, right, bottom }: Box, margin: number): Box {
  return { left: left - margin, top: top - margin, right: right + margin, bottom: bottom + margin };
}

export function is_empty({ left, top, right, bottom }: Box): boolean {
  return left >= right || top >= bottom;
}
