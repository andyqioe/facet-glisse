import { Button } from "facet";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** The names of the groups are the names of the CSS classes. */
const WORDS = /(?<code_note>\/\*[\s\S]*?\*\/|\/\/.*)|(?<code_text>"[^"\n]*"|`[^`]*`)|(?<code_word>\b(?:import|from|export|default|function|const|return|type|as)\b)|(?<code_part><\/?[A-Z]\w*|\/>|<\/?[a-z]\w*(?=[ >]))/g;

const LABEL_MS = 1600;

/** Shows code. The button puts it on the clipboard. */
export function CodeBlock({ code }: { code: string }) {
  const block = useRef<HTMLElement>(null);
  const [is_copied, set_copied] = useState(false);
  useEffect(() => {
    if (!is_copied) return;
    const timer = setTimeout(() => set_copied(false), LABEL_MS);
    return () => clearTimeout(timer);
  }, [is_copied]);
  const copy_code = async () => set_copied(await _copy_text(code, block.current as HTMLElement));
  return (
    <div className="code_block">
      <pre className="text_code" tabIndex={0} aria-label="Code">
        <code ref={block}>{_color_words(code)}</code>
      </pre>
      <Button size="sm" onClick={copy_code}>
        {is_copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

function _color_words(code: string): ReactNode[] {
  const matches = [...code.matchAll(WORDS)];
  const ends = [0, ...matches.map((match) => match.index + match[0].length)];
  const pieces = matches.flatMap((match, i) => [
    code.slice(ends[i], match.index),
    <span key={match.index} className={_find_class(match)}>
      {match[0]}
    </span>,
  ]);
  return [...pieces, code.slice(ends[ends.length - 1])];
}

function _find_class(match: RegExpMatchArray): string | undefined {
  return Object.keys(match.groups ?? {}).find((name) => match.groups?.[name]);
}

/** Some frames do not let a page use the clipboard. Then the text is selected, and the reader can copy it. */
async function _copy_text(text: string, block: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    getSelection()?.selectAllChildren(block);
    return document.execCommand("copy");
  }
}
