import { Button, Dialog, Room } from "facet";
import { useState } from "react";

export default function Example() {
  const [is_open, set_open] = useState(false);
  const [is_on, set_on] = useState(true);
  const turn_off = () => {
    set_on(false);
    set_open(false);
  };
  return (
    <Room power={is_on ? 1 : 0}>
      {is_on ? (
        <Button onClick={() => set_open(true)}>Turn off the lamp…</Button>
      ) : (
        <Button onClick={() => set_on(true)}>Turn on the lamp</Button>
      )}
      <Dialog
        open={is_open}
        onOpenChange={set_open}
        title="Turn off the lamp?"
        description="The shards go away until you turn the lamp on again."
        actions={
          <>
            <Button onClick={() => set_open(false)}>Cancel</Button>
            <Button variant="filled" onClick={turn_off}>
              Turn off
            </Button>
          </>
        }
      />
    </Room>
  );
}
