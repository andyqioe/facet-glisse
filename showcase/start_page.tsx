import { Button, Glass, Room, useSidebar } from "facet";
import { useState } from "react";
import { CodeBlock } from "./code_block.tsx";
import { find_address, PART_GROUPS, write_label } from "./parts.ts";
import { link_to } from "./router.ts";

/** On a narrow screen the crystal is smaller, and it stands below the card. */
const WIDE_VIEW = { zoom: 1.35, place: 0.74 };
const NARROW_VIEW = { zoom: 0.8, place: 0.6 };

const FACTS = [
  ["The parts are Glisse", "You get all 23 components of Glisse 1.0.2, a library for React. Facet does not change what they do."],
  ["The light is calculated", "The GPU follows the light of the lamp through the 23 cut faces of the crystal, and draws each shard where it lands."],
  ["The glass bends it", "Each part shows the picture behind it, moved and split into colors at its edge. Put a part on a shard to see it."],
];

const SETUP = `import { Button, Room } from "facet";
import "facet/facet.css";

export function App() {
  return (
    <Room style={{ height: "100svh", display: "grid", placeContent: "center" }}>
      <Button>Start</Button>
    </Room>
  );
}`;

export function StartPage() {
  const [turn, set_turn] = useState(80);
  const { isMobile: is_narrow } = useSidebar();
  return (
    <>
      <Room className="hero" turn={turn} on_turn={set_turn} {...(is_narrow ? NARROW_VIEW : WIDE_VIEW)}>
        <Glass className="facet_card hero_card">
          <h1 className="text_title">Facet</h1>
          <p className="text_body">
            The Glisse components in a room with a cut crystal. The crystal breaks the light of a lamp into shards, and the glass bends them.
          </p>
          <div className="actions">
            <Button variant="filled" onClick={() => location.assign(link_to("/parts/room"))}>
              See the parts
            </Button>
            <Button onClick={() => location.assign(link_to("/glass"))}>Set the glass</Button>
          </div>
        </Glass>
        <p className="hero_note text_note">Drag the crystal to turn it</p>
      </Room>

      <div className="facts">
        {FACTS.map(([title, text]) => (
          <section key={title}>
            <h2 className="text_subhead">{title}</h2>
            <p className="text_label">{text}</p>
          </section>
        ))}
      </div>

      <h2 className="text_heading">Use it</h2>
      <p className="text_body">Import the styles one time. Then put your parts in a Room, and give the Room a height.</p>
      <CodeBlock code={SETUP} />

      <h2 className="text_heading">All parts</h2>
      <div className="part_lists">
        {PART_GROUPS.map(({ group, parts }) => (
          <section key={group}>
            <h3 className="text_subhead">{group}</h3>
            <ul>
              {parts.map((part) => (
                <li key={part.name}>
                  <a href={link_to(find_address(part))}>{write_label(part)}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
