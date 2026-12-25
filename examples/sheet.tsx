import { Button, Room, Sheet, Slider, Switch } from "facet";
import { useState } from "react";

export default function Example() {
  const [is_open, set_open] = useState(false);
  const [is_on, set_on] = useState(true);
  const [turn, set_turn] = useState(80);
  return (
    <Room power={is_on ? 1 : 0} turn={turn}>
      <Button onClick={() => set_open(true)}>Set the light…</Button>
      <Sheet aria-label="Light" open={is_open} onOpenChange={set_open}>
        <div style={{ display: "grid", gap: "var(--gap_part)" }}>
          <label className="facet_line">
            Lamp <Switch checked={is_on} onCheckedChange={set_on} />
          </label>
          <div>
            Turn of the crystal
            <Slider aria-label="Turn of the crystal" max={360} value={turn} onValueChange={set_turn} />
          </div>
          <Button variant="filled" onClick={() => set_open(false)}>
            Done
          </Button>
        </div>
      </Sheet>
    </Room>
  );
}
