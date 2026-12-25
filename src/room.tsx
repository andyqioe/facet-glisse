/** The room behind the glass: a wall, a lamp, and a cut crystal that breaks the light into shards. */

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { ForwardRefExoticComponent, HTMLAttributes, PointerEvent, RefAttributes } from "react";
import { RoomView } from "./room_view.ts";
import { LAMPS } from "./scene.ts";
import type { Lamp } from "./scene.ts";

export type RoomProps = HTMLAttributes<HTMLDivElement> & {
  /** Where the lamp is, in degrees. `LAMPS` has three lamps that give good light. */
  lamp?: Lamp;
  /** Brightness of the lamp. 0 is off. */
  power?: number;
  /** Turn of the crystal, in degrees. */
  turn?: number;
  /** Lets the reader turn the crystal with the pointer. You get the new turn, in degrees. */
  on_turn?: (turn: number) => void;
  /** Width of the colored fringes. 0 gives white light only. */
  fire?: number;
  /** Where the crystal stands, from the left edge (0) to the right edge (1). */
  place?: number;
  /** Size of the crystal. At 1, it is about half as high as the room. */
  zoom?: number;
};

const DEGREES_PER_PX = 0.4;

export const Room: ForwardRefExoticComponent<RoomProps & RefAttributes<HTMLDivElement>> = forwardRef(function Room(props, ref) {
  const { lamp = LAMPS.MORNING, power = 1, turn = 80, on_turn, fire = 0.02, place = 0.8, zoom = 1.7, ...rest } = props;
  const { className = "", children, ...others } = rest;
  const { side, height } = lamp;
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<RoomView | null>(null);
  useImperativeHandle(ref, () => room.current as HTMLDivElement);

  useEffect(() => {
    if (!room.current || !canvas.current) return;
    const opened = new RoomView(room.current, canvas.current);
    view.current = opened;
    return () => opened.close();
  }, []);
  useEffect(() => {
    view.current?.show({ side, height, power, turn, fire, place, zoom });
  }, [side, height, power, turn, fire, place, zoom]);

  return (
    <div {...others} ref={room} className={`facet_room ${className}`} data-theme="dark">
      <canvas ref={canvas} data-glisse-backdrop="" aria-hidden="true" {..._use_drag(turn, on_turn)} />
      {children}
    </div>
  );
});

type Grip = { x: number; turn: number };

/** The crystal follows the pointer. The distance from the first point gives the turn. */
function _use_drag(turn: number, on_turn: RoomProps["on_turn"]) {
  const grip = useRef<Grip | null>(null);
  if (!on_turn) return {};
  const take = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { x: event.clientX, turn };
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!grip.current) return;
    on_turn(grip.current.turn + (event.clientX - grip.current.x) * DEGREES_PER_PX);
  };
  const drop = () => {
    grip.current = null;
  };
  return { onPointerDown: take, onPointerMove: move, onPointerUp: drop, onPointerCancel: drop, "data-grip": "" };
}
