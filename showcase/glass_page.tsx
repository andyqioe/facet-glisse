import { Button, Glass, Room, SegmentedControl, Slider, Switch } from "facet";
import { useState } from "react";
import { CodeBlock } from "./code_block.tsx";
import { Corner, FIRST_GLASS, list_tokens, read_corner } from "./glass.ts";
import { Lens } from "./lens.tsx";
import type { Setting } from "./pages.tsx";

const RANGES = [
  { name: "bend", label: "Bend", min: 0, max: 6, step: 0.1, unit: "" },
  { name: "dispersion", label: "Split of the colors", min: 0, max: 6, step: 0.1, unit: "" },
  { name: "frost", label: "Frost", min: 0, max: 12, step: 0.5, unit: " px" },
  { name: "gain", label: "Light", min: 0.3, max: 0.8, step: 0.01, unit: "" },
] as const;

const CORNER_ITEMS = [
  { value: Corner.ROUND, label: "Round" },
  { value: Corner.SQUIRCLE, label: "Squircle" },
  { value: Corner.CUT, label: "Cut" },
];

const TURN_STEP = 60;

export function GlassPage({ glass, set_glass }: Setting) {
  const [is_on, set_on] = useState(true);
  const [turn, set_turn] = useState(80);
  const css = `:root {\n${list_tokens(glass)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n")}\n}`;
  return (
    <article>
      <h1 className="text_title">Set the glass</h1>
      <p className="text_body">Five tokens make the glass. Change them here, and all pages of this site change with them. Drag the lens to see the effect.</p>

      <Room className="bench" power={is_on ? 1 : 0} turn={turn} on_turn={set_turn} zoom={1.5} place={0.72}>
        <Glass className="facet_card">
          <label className="facet_line">
            Lamp <Switch checked={is_on} onCheckedChange={set_on} />
          </label>
          <div className="actions">
            <Button onClick={() => set_turn(turn - TURN_STEP)}>Turn left</Button>
            <Button onClick={() => set_turn(turn + TURN_STEP)}>Turn right</Button>
          </div>
        </Glass>
        <Lens />
      </Room>

      <div className="settings">
        {RANGES.map(({ name, label, min, max, step, unit }) => (
          <div key={name}>
            <div className="facet_line text_label">
              {label}
              <output className="text_note">{glass[name] + unit}</output>
            </div>
            <Slider
              aria-label={label}
              min={min}
              max={max}
              step={step}
              value={glass[name]}
              onValueChange={(value) => set_glass({ ...glass, [name]: value })}
            />
          </div>
        ))}
      </div>
      <div className="settings_end">
        <SegmentedControl
          aria-label="Corners"
          items={CORNER_ITEMS}
          value={glass.corner}
          onValueChange={(value) => set_glass({ ...glass, corner: read_corner(value) })}
        />
        <Button onClick={() => set_glass(FIRST_GLASS)}>Reset</Button>
      </div>

      <h2 className="text_heading">Your tokens</h2>
      <p className="text_body">Put these lines in your style sheet, after facet.css.</p>
      <CodeBlock code={css} />

      <h2 className="text_heading">How to use them</h2>
      <ul className="rules text_body">
        <li>Keep Light at 0.5 or less. Above that value, labels are hard to read when a shard is behind them.</li>
        <li>Bend and Split of the colors change only the edge of the glass. Thus they do not make text harder to read.</li>
        <li>Cut corners are like the crystal. A browser that cannot draw them shows round corners.</li>
      </ul>
    </article>
  );
}
