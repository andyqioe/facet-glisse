import { Glass, LAMPS, Room, SegmentedControl, Slider } from "facet";
import type { Lamp } from "facet";
import { useState } from "react";

const LAMP_ITEMS = [
  { value: "MORNING", label: "Morning" },
  { value: "NOON", label: "Noon" },
  { value: "EVENING", label: "Evening" },
];

export default function Example() {
  const [lamp, set_lamp] = useState<Lamp>(LAMPS.MORNING);
  const [turn, set_turn] = useState(80);
  return (
    <Room lamp={lamp} turn={turn} on_turn={set_turn}>
      <Glass className="facet_card" style={{ width: 300 }}>
        <SegmentedControl
          aria-label="Lamp"
          items={LAMP_ITEMS}
          defaultValue="MORNING"
          onValueChange={(name) => set_lamp(LAMPS[name as keyof typeof LAMPS])}
        />
        <div>
          Turn of the crystal
          <Slider aria-label="Turn of the crystal" min={-360} max={360} value={turn} onValueChange={set_turn} />
        </div>
      </Glass>
    </Room>
  );
}
