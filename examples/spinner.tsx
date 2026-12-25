import { Glass, Room, Spinner } from "facet";

export default function Example() {
  return (
    <Room turn={140}>
      <Glass className="facet_card">
        <div className="facet_line">
          <Spinner size="sm" />
          <Spinner />
          <Spinner size="lg" />
          The next scene opens
        </div>
      </Glass>
    </Room>
  );
}
