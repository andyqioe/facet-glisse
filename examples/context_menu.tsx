import { ContextMenu, Glass, Room } from "facet";
import { useState } from "react";

const FIRST_TURN = 236;
const STEP = 60;

export default function Example() {
  const [turn, set_turn] = useState(FIRST_TURN);
  return (
    <Room turn={turn}>
      <ContextMenu
        aria-label="Crystal"
        items={[
          { label: "Turn left", onSelect: () => set_turn(turn - STEP) },
          { label: "Turn right", onSelect: () => set_turn(turn + STEP) },
          "separator",
          { label: "Reset", onSelect: () => set_turn(FIRST_TURN) },
        ]}
      >
        <Glass className="facet_card" style={{ padding: "48px 32px" }}>
          Right-click here, or press and hold
        </Glass>
      </ContextMenu>
    </Room>
  );
}
