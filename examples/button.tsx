import { Button, Room } from "facet";
import { useState } from "react";
import { TURN_RIGHT } from "./icons";

const FIRST_TURN = 80;
const STEP = 60;

export default function Example() {
  const [turn, set_turn] = useState(FIRST_TURN);
  return (
    <Room turn={turn}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "var(--gap_line)" }}>
        <Button variant="filled" icon={TURN_RIGHT} onClick={() => set_turn(turn + STEP)}>
          Turn the crystal
        </Button>
        <Button onClick={() => set_turn(FIRST_TURN)}>Reset</Button>
        <Button destructive>Delete</Button>
        <Button loading>Save</Button>
      </div>
    </Room>
  );
}
