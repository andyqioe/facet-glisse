Facet puts the components of Glisse in a room with a cut crystal. The crystal breaks the light of one lamp into shards with a yellow edge and a blue edge. The shards land on a warm wall, and each piece of glass bends the light that is behind it.

The components are the 23 components of [Glisse](https://glisse.kelvinzhang.ca/) 1.0.2, a library for React by Kelvin Zhang, with an MIT license. Facet does not change what they do. It adds the room, the colors and the values of the glass.

Use Facet for a page with a small number of important controls: a player, a light control, an exhibition, a first screen. Do not use it for a page with dense tables.

## Start

In a project with React 18 or later:

```tsx
import { Button, Room } from "facet";
import "facet/facet.css";

<Room style={{ height: "100svh", display: "grid", placeContent: "center" }}>
  <Button>Start</Button>
</Room>
```

In one HTML file, load `tokens.css`, `components/bundle.css`, React and `components/bundle.js`, in this order. The parts are then in `window.Facet`.

## The room

- Put the glass inside a `Room`. Glass on a plain page is only an outline.
- Use one room in a view. All rooms of a page use one GPU context, but the reader looks at one room at a time.
- Let the room show the state of the app. A switch turns off the lamp, a slider turns the crystal. The light moves to its new place by itself.
- Do not put pictures or gradients behind the glass. The light is the decoration.
- Keep free wall around the parts. Without wall, there is no light to bend.
- The page around a room has the color `wall_cool`. The edge of the room then almost goes away.

## The glass

- All controls are glass. Do not put a control in a `Glass` when it has no text beside it.
- Text needs glass below it. Use `Glass` with the class `facet_card` for a label, a sentence or a list.
- Use `variant="regular"` for long text, because it has more frost. Use `variant="clear"` only for a lens or for very large words.
- The tokens `bend`, `dispersion`, `frost`, `gain` and `shine` make the glass of all parts. Change them on `:root`, not on one part.
- Keep `gain` at 0.5 or less. Then each label is easy to read, also above the brightest shard.
- Set `corner_shape` to `bevel`, and all corners are cut like the crystal. A browser that cannot draw them shows round corners.

## Color

- Text on the wall and on glass is `ivory`. Notes are `ivory_soft`.
- `gold` is the accent: one main button, a switch that is on, the filled part of a slider. Text on gold is `umber`.
- The selected segment is `ivory` with `umber` text, as if the lamp shines on it.
- `ember` is only for an action that deletes something. As text, use `ember_soft`.
- `blue_fringe` is only for links in text.
- Do not tint the glass with other colors. It takes its color from the light behind it.

## Type

- Set all text in Commissioner. Its sharp ends agree with the cut crystal. It is free to use with the SIL Open Font License (`OFL.txt`).
- Use `text_title` one time on a page, `text_heading` for sections and `text_subhead` in cards.
- Set sentences in `text_body`, labels in `text_label` and notes in `text_note`.
- Write in sentence case. Do not write words in capitals.

## Layout

- Put `gap_tight` or `gap_line` inside a group, `gap_part` between rows, `gap_group` between groups and `gap_section` between sections.
- In a card, use the class `facet_line` for a text with its control at the end, and `facet_choice` for a box with its text beside it.
- Put the crystal at one side, with `place`, and the parts at the other side.
- On a phone, put the parts above the crystal or make the crystal smaller, with `zoom`.

## Motion

- The parts move as Glisse moves them. Do not add effects to them.
- The room moves only when the app changes something. Do not turn the crystal in a loop.
- With reduced motion, the room and the parts change at once.

## Words

- Use short sentences, the active voice and one word for one meaning.
- Start a button with a verb: “Turn the crystal”.
- Write the title of a dialog as a question: “Turn off the lamp?”. Use the same verb in its button: “Turn off”.

## Access

- Each label on the glass has a contrast of 4.8 to 1 or more, also where the wall is in full light.
- The focus ring is ivory between two umber lines, so it is easy to see on the wall and on a shard. Do not remove it.
- A part without text needs an `aria-label`.
- Without WebGL2, the room is a flat wall in `wall_cool`, without light to bend. All parts continue to work.
- When a reader asks for less transparency or more contrast, the cards and the controls become solid and dark.

## License

The code of Glisse in `components/bundle.js` and `components/index.d.ts` keeps its MIT license, Copyright (c) 2026 Kelvin Zhang. The text is at the top of the bundle.
