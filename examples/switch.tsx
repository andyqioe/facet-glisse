import { Glass, Room, Switch } from "facet";
import { useState } from "react";

const WIDE_FIRE = 0.04;

export default function Example() {
  const [is_on, set_on] = useState(true);
  const [has_fringes, set_fringes] = useState(true);
  return (
    <Room power={is_on ? 1 : 0} fire={has_fringes ? WIDE_FIRE : 0}>
      <Glass className="facet_card">
        <label className="facet_line">
          Lamp <Switch checked={is_on} onCheckedChange={set_on} />
        </label>
        <label className="facet_line">
          Colored fringes <Switch checked={has_fringes} onCheckedChange={set_fringes} />
        </label>
      </Glass>
    </Room>
  );
}
