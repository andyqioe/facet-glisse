import { SegmentedControl } from "facet";
import { useState } from "react";
import type { ReactNode } from "react";
import { EXAMPLES } from "facet:examples";
import { PROPS } from "facet:props";
import type { Prop } from "facet:props";
import { CodeBlock } from "./code_block.tsx";
import { write_label } from "./parts.ts";
import type { Part } from "./parts.ts";

enum View {
  PREVIEW = "Preview",
  CODE = "Code",
}

const VIEW_ITEMS = Object.values(View).map((view) => ({ value: view, label: view }));
const GLISSE_DOCS = "https://glisse.kelvinzhang.ca/docs/components/";
const OWN_PART = "Room";

export function PartPage({ part }: { part: Part }) {
  const [view, set_view] = useState<string>(View.PREVIEW);
  const { Example, code } = EXAMPLES[part.file];
  const is_own = part.name === OWN_PART;
  return (
    <article>
      <h1 className="text_title">{write_label(part)}</h1>
      <p className="text_body">{part.lead}</p>
      <div className="part_view">
        <SegmentedControl aria-label="View" size="sm" items={VIEW_ITEMS} value={view} onValueChange={set_view} />
        {view === View.CODE ? <CodeBlock code={code} /> : <Example />}
      </div>

      <h2 className="text_heading">How to use it</h2>
      <ul className="rules text_body">
        {part.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>

      {(part.types ?? [part.name]).map((name) => (
        <PropList key={name} name={name} props={PROPS[name]} />
      ))}
      {is_own ? null : (
        <p className="docs_link text_body">
          <a href={GLISSE_DOCS + part.file.replaceAll("_", "-")} target="_blank" rel="noopener">
            All examples of this component in the Glisse docs
          </a>
        </p>
      )}
    </article>
  );
}

/** The text of each prop is the text of its author, from the types of the library. */
function PropList({ name, props }: { name: string; props: Prop[] }) {
  return (
    <>
      <h2 className="text_heading">Props of {name}</h2>
      <dl className="props">
        {props.map((prop) => (
          <div key={prop.name}>
            <dt className="text_code">
              {prop.name}
              {prop.is_required ? <span className="text_note"> necessary</span> : null}
            </dt>
            <dd>
              <code className="text_code">{prop.type}</code>
              {prop.text ? <p className="text_label">{_mark_code(prop.text)}</p> : null}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** In a comment, code is between two ` marks. */
function _mark_code(text: string): ReactNode[] {
  const is_code = (i: number) => i % 2 === 1;
  return text.split("`").map((piece, i) => (is_code(i) ? <code key={i}>{piece}</code> : piece));
}
