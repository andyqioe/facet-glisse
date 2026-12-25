import { Glass, RadioGroup, Room } from "facet";
import { useState } from "react";

const SIZES = [
  { value: "1", label: "Small crystal" },
  { value: "1.7", label: "Medium crystal" },
  { value: "2.4", label: "Large crystal" },
];

export default function Example() {
  const [zoom, set_zoom] = useState("1.7");
  return (
    <Room zoom={Number(zoom)} turn={140}>
      <Glass className="facet_card">
        <RadioGroup aria-label="Size" items={SIZES} value={zoom} onValueChange={set_zoom} />
      </Glass>
    </Room>
  );
}
