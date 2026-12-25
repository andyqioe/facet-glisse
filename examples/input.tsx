import { Input, Room } from "facet";
import { useState } from "react";

export default function Example() {
  const [turn, set_turn] = useState("80");
  return (
    <Room turn={Number(turn) || 0}>
      <div style={{ display: "grid", gap: "var(--gap_line)", width: 240 }}>
        <Input aria-label="Name" placeholder="Name of the scene" clearable />
        <Input aria-label="Turn of the crystal" inputMode="numeric" trailing="degrees" value={turn} onValueChange={set_turn} />
      </div>
    </Room>
  );
}
