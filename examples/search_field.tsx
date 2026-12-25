import { Glass, Room, SearchField } from "facet";
import { useState } from "react";

const FACETS = ["Table", "Crown", "Girdle", "Pavilion", "Culet", "Star facet", "Main facet"];

export default function Example() {
  const [query, set_query] = useState("");
  const found = FACETS.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
  return (
    <Room turn={20}>
      <Glass className="facet_card" style={{ width: 260, height: 190, alignContent: "start" }}>
        <SearchField aria-label="Find a part of a cut stone" placeholder="Find a facet" value={query} onValueChange={set_query} />
        <p>{found.length > 0 ? found.join(", ") : "No facet has this name."}</p>
      </Glass>
    </Room>
  );
}
