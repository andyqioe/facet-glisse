import { Glass, Room, Stepper } from "facet";
import { useState } from "react";

export default function Example() {
  const [turn, set_turn] = useState(20);
  return (
    <Room turn={turn}>
      <Glass className="facet_card">
        <div className="facet_line">
          Turn: {turn}°
          <Stepper aria-label="Turn of the crystal" min={-360} max={360} step={20} value={turn} onValueChange={set_turn} />
        </div>
      </Glass>
    </Room>
  );
}
