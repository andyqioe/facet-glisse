import { Glass } from "facet";
import { useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";

const SIZE_PX = 148;
const STEP_PX = 16;
/** Glass that goes over the edge of the picture does not bend it. */
const MARGIN_PX = 6;

const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP_PX, 0],
  ArrowRight: [STEP_PX, 0],
  ArrowUp: [0, -STEP_PX],
  ArrowDown: [0, STEP_PX],
};

/** The glass is a dome here: it bends the light up to its middle, and it has no frost. */
const DOME = {
  position: "absolute",
  left: "36%",
  top: "24%",
  width: SIZE_PX,
  height: SIZE_PX,
  borderRadius: "50%",
  "--lg-corner-shape": "round",
  "--lg-glass-depth": 0.55,
  "--lg-glass-zoom": 1.3,
  "--lg-glass": "var(--clear)",
  "--lg-gain": 1,
  "--lg-blur": "0px",
} as CSSProperties;

/** How far the lens is from its first place. */
type Move = { x: number; y: number };

/** A round piece of clear glass that the reader can move. */
export function Lens() {
  const [place, set_place] = useState<Move>({ x: 0, y: 0 });
  const grip = useRef<Move | null>(null);

  const move = (lens: HTMLElement, to: Move) => set_place(_keep_inside(lens, to));
  const take = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { x: event.clientX - place.x, y: event.clientY - place.y };
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!grip.current) return;
    move(event.currentTarget, { x: event.clientX - grip.current.x, y: event.clientY - grip.current.y });
  };
  const drop = () => {
    grip.current = null;
  };
  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const way = STEPS[event.key];
    if (!way) return;
    event.preventDefault();
    move(event.currentTarget, { x: place.x + way[0], y: place.y + way[1] });
  };

  return (
    <Glass
      className="lens"
      variant="clear"
      role="img"
      aria-label="Lens. The arrow keys move it."
      tabIndex={0}
      style={{ ...DOME, translate: `${place.x}px ${place.y}px` }}
      onPointerDown={take}
      onPointerMove={drag}
      onPointerUp={drop}
      onPointerCancel={drop}
      onKeyDown={step}
    />
  );
}

function _keep_inside(lens: HTMLElement, { x, y }: Move): Move {
  const { offsetLeft: left, offsetTop: top, offsetParent: room } = lens;
  if (!room) return { x, y };
  return {
    x: _clamp(x, MARGIN_PX - left, room.clientWidth - SIZE_PX - MARGIN_PX - left),
    y: _clamp(y, MARGIN_PX - top, room.clientHeight - SIZE_PX - MARGIN_PX - top),
  };
}

function _clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(value, high));
}
