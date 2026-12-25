import { Room, TabBar } from "facet";
import { useState } from "react";
import { CRYSTAL, SHARDS, WALL } from "./icons";

/** Each tab shows a different part of the room. */
const VIEWS = {
  wall: { place: 0.8, zoom: 1.1 },
  crystal: { place: 0.5, zoom: 2.1 },
  shards: { place: 1.1, zoom: 2.6 },
};
const TABS = [
  { value: "wall", label: "Wall", icon: WALL },
  { value: "crystal", label: "Crystal", icon: CRYSTAL },
  { value: "shards", label: "Shards", icon: SHARDS },
];

export default function Example() {
  const [name, set_name] = useState("shards");
  return (
    <Room {...VIEWS[name as keyof typeof VIEWS]}>
      <TabBar aria-label="View" items={TABS} value={name} onValueChange={set_name} />
    </Room>
  );
}
