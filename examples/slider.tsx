import { Glass, Room, Slider } from "facet";
import { useState } from "react";

export default function Example() {
  const [height, set_height] = useState(14);
  return (
    <Room lamp={{ side: 48, height }}>
      <Glass className="facet_card" style={{ width: 260, gap: 0 }}>
        <div className="facet_line">
          Height of the lamp <output>{height}°</output>
        </div>
        <Slider aria-label="Height of the lamp" min={4} max={45} value={height} onValueChange={set_height} />
      </Glass>
    </Room>
  );
}
