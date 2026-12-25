import { Combobox, Room } from "facet";
import { useState } from "react";

/** Height of the sun at noon on 21 December, in degrees. */
const SUN_HEIGHTS: Record<string, number> = {
  Cairo: 37,
  London: 15,
  Madrid: 26,
  Oslo: 7,
  Paris: 18,
  Reykjavik: 2,
  Rome: 25,
  "San Francisco": 29,
  Seoul: 29,
  Tokyo: 31,
  Vancouver: 17,
};

export default function Example() {
  const [city, set_city] = useState<string | null>("Oslo");
  return (
    <Room lamp={{ side: 40, height: SUN_HEIGHTS[city ?? "Oslo"] }}>
      <Combobox
        aria-label="City"
        placeholder="Choose a city"
        items={Object.keys(SUN_HEIGHTS).map((value) => ({ value }))}
        value={city}
        onValueChange={set_city}
        style={{ width: 240 }}
      />
    </Room>
  );
}
