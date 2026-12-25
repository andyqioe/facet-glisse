import { Menu, Room } from "facet";
import { useState } from "react";
import { TURN_LEFT, TURN_RIGHT } from "./icons";

const FIRST_TURN = 140;
const STEP = 60;

export default function Example() {
  const [turn, set_turn] = useState(FIRST_TURN);
  return (
    <Room turn={turn}>
      <Menu
        aria-label="Crystal"
        items={[
          { label: "Turn left", icon: TURN_LEFT, onSelect: () => set_turn(turn - STEP) },
          { label: "Turn right", icon: TURN_RIGHT, onSelect: () => set_turn(turn + STEP) },
          "separator",
          { label: "Reset", onSelect: () => set_turn(FIRST_TURN) },
          { label: "Delete", destructive: true },
        ]}
      />
    </Room>
  );
}
