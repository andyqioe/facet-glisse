import { Glass, Progress, Room } from "facet";

export default function Example() {
  return (
    <Room turn={300}>
      <Glass className="facet_card" style={{ width: 260 }}>
        <p>18 of 23 facets are cut</p>
        <Progress aria-label="Cut facets" value={18} max={23} />
        <p>The polish starts…</p>
        <Progress aria-label="Polish" />
      </Glass>
    </Room>
  );
}
