import { Glass, Room, ScrollArea } from "facet";

const NOTES = [
  ["Morning", "The lamp is 21 degrees up. The large shards are on the wall beside the crystal."],
  ["Noon", "The lamp is 36 degrees up. The light goes down, and most of it lands on the plinth."],
  ["Evening", "The lamp is 6 degrees up. The shards go up the wall, and their fringes become wide."],
  ["Night", "The lamp is off. You see the crystal only in the light of the room."],
];

export default function Example() {
  return (
    <Room turn={300}>
      <Glass variant="regular" style={{ width: 280, height: 210, borderRadius: "var(--corner_card)", overflow: "hidden" }}>
        <ScrollArea>
          <div className="facet_card">
            {NOTES.map(([title, text]) => (
              <p key={title}>
                <strong>{title}</strong>
                <br />
                {text}
              </p>
            ))}
          </div>
        </ScrollArea>
      </Glass>
    </Room>
  );
}
