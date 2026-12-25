import { Room, Select } from "facet";
import { useState } from "react";

const SIDES = [
  { value: "80", label: "Front" },
  { value: "170", label: "Right side" },
  { value: "260", label: "Back" },
  { value: "350", label: "Left side" },
];

export default function Example() {
  const [turn, set_turn] = useState("260");
  return (
    <Room turn={Number(turn)}>
      <Select aria-label="Side of the crystal" items={SIDES} value={turn} onValueChange={set_turn} />
    </Room>
  );
}
