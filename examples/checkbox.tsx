import { Checkbox, Glass, Room } from "facet";
import { useState } from "react";

export default function Example() {
  const [is_on, set_on] = useState(true);
  const [has_fringes, set_fringes] = useState(false);
  const has_all = is_on && has_fringes;
  const has_some = is_on || has_fringes;
  const set_all = (is_checked: boolean) => {
    set_on(is_checked);
    set_fringes(is_checked);
  };
  return (
    <Room power={is_on ? 1 : 0} fire={has_fringes ? 0.04 : 0}>
      <Glass className="facet_card">
        <label className="facet_choice">
          <Checkbox checked={has_all} indeterminate={has_some && !has_all} onCheckedChange={set_all} /> All light
        </label>
        <label className="facet_choice">
          <Checkbox checked={is_on} onCheckedChange={set_on} /> Lamp
        </label>
        <label className="facet_choice">
          <Checkbox checked={has_fringes} onCheckedChange={set_fringes} /> Colored fringes
        </label>
      </Glass>
    </Room>
  );
}
