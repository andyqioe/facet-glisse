import { Button, Input, Modal, Room, Select, Switch } from "facet";
import { useState } from "react";

const SIDES = [
  { value: "80", label: "Front" },
  { value: "170", label: "Right side" },
  { value: "260", label: "Back" },
  { value: "350", label: "Left side" },
];

export default function Example() {
  const [is_open, set_open] = useState(false);
  const [turn, set_turn] = useState("80");
  return (
    <Room turn={Number(turn)}>
      <Button onClick={() => set_open(true)}>New scene…</Button>
      <Modal
        open={is_open}
        onOpenChange={set_open}
        title="New scene"
        footer={
          <>
            <Button onClick={() => set_open(false)}>Cancel</Button>
            <Button variant="filled" onClick={() => set_open(false)}>
              Save
            </Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "var(--gap_line)" }}>
          <Input aria-label="Name" placeholder="Name of the scene" style={{ maxWidth: "none" }} />
          <label className="facet_line">
            Side of the crystal <Select items={SIDES} value={turn} onValueChange={set_turn} />
          </label>
          <label className="facet_line">
            Share the scene <Switch defaultChecked />
          </label>
        </div>
      </Modal>
    </Room>
  );
}
