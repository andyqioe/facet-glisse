import { LAMPS, Room, SegmentedControl } from "facet";
import { useState } from "react";

const LAMP_ITEMS = [
  { value: "MORNING", label: "Morning" },
  { value: "NOON", label: "Noon" },
  { value: "EVENING", label: "Evening" },
];

export default function Example() {
  const [name, set_name] = useState("EVENING");
  return (
    <Room lamp={LAMPS[name as keyof typeof LAMPS]}>
      <SegmentedControl aria-label="Lamp" items={LAMP_ITEMS} value={name} onValueChange={set_name} />
    </Room>
  );
}
