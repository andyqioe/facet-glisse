import { Glass, LAMPS, Room, Toolbar, ToolbarTitle } from "facet";
import { useState } from "react";
import { MOON, SUN, SUNRISE, TURN_LEFT, TURN_RIGHT } from "./icons";

const STEP = 45;

export default function Example() {
  const [lamp, set_lamp] = useState(LAMPS.MORNING);
  const [turn, set_turn] = useState(80);
  return (
    <Room lamp={lamp} turn={turn} zoom={1.4} style={{ alignContent: "start" }}>
      <Toolbar
        aria-label="Crystal"
        style={{ width: "min(100%, 560px)" }}
        items={[
          [
            { label: "Turn left", icon: TURN_LEFT, onSelect: () => set_turn(turn - STEP) },
            { label: "Turn right", icon: TURN_RIGHT, onSelect: () => set_turn(turn + STEP) },
          ],
          <Glass key="title" style={{ borderRadius: 18, padding: "2px 16px" }}>
            <ToolbarTitle title="Crystal" subtitle={`${turn}°`} />
          </Glass>,
          "spacer",
          [
            { label: "Morning", icon: SUNRISE, pressed: lamp === LAMPS.MORNING, onSelect: () => set_lamp(LAMPS.MORNING) },
            { label: "Noon", icon: SUN, pressed: lamp === LAMPS.NOON, onSelect: () => set_lamp(LAMPS.NOON) },
            { label: "Evening", icon: MOON, pressed: lamp === LAMPS.EVENING, onSelect: () => set_lamp(LAMPS.EVENING) },
          ],
        ]}
      />
    </Room>
  );
}
