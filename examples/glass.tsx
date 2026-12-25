import { Glass, Room } from "facet";

export default function Example() {
  return (
    <Room turn={20}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "var(--gap_line)" }}>
        <Glass className="facet_card" interactive>
          <p>
            <strong>Default</strong>
            <br />
            Controls and cards
          </p>
        </Glass>
        <Glass className="facet_card" variant="regular" interactive>
          <p>
            <strong>Regular</strong>
            <br />
            Long text
          </p>
        </Glass>
        <Glass className="facet_card" variant="clear" interactive>
          <p>
            <strong>Clear</strong>
            <br />
            One large word
          </p>
        </Glass>
      </div>
    </Room>
  );
}
