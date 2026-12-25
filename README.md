# Facet

Facet puts the 23 components of [Glisse](https://glisse.kelvinzhang.ca/) for React in a room with a cut crystal. The crystal breaks the light of one lamp into shards, and each piece of glass bends the light that is behind it. The GPU draws the room and the glass.

![The start page of the showcase. A card of glass is in front of a crystal, and shards of light are on the wall.](screenshots/start.jpg)

There is also a [version for SwiftUI](https://github.com/andyqioe/facet-glisse-swiftui).

## Demo

| Button | Menu |
| --- | --- |
| ![Four buttons above the shards](screenshots/button.jpg) | ![A menu with four actions](screenshots/menu.jpg) |
| **Switch** | **Slider** |
| ![Two switches: one for the lamp and one for the colored fringes](screenshots/switch.jpg) | ![A slider that sets the height of the lamp](screenshots/slider.jpg) |
| **Segmented control** | **Tab bar** |
| ![A segmented control with Morning, Noon and Evening](screenshots/segmented_control.jpg) | ![A tab bar with three tabs](screenshots/tab_bar.jpg) |
| **Toolbar** | **Sidebar** |
| ![A toolbar with three groups of glass](screenshots/toolbar.jpg) | ![A sidebar with the four sides of the crystal](screenshots/sidebar.jpg) |
| **Dialog** | **Sheet** |
| ![A dialog that asks to turn off the lamp](screenshots/dialog.jpg) | ![A sheet with a switch and a slider](screenshots/sheet.jpg) |

The showcase has a page for each part, and a page that sets the glass:

![The page Set the glass. A round lens bends a shard, and four sliders change the glass.](screenshots/glass.jpg)

It also works on a phone:

| | | |
| --- | --- | --- |
| ![The start page on a phone](screenshots/phone_start.jpg) | ![The list of pages on a phone](screenshots/phone_pages.jpg) | ![The page of the room on a phone](screenshots/phone_part.jpg) |

To open the showcase on your computer, use `npm install && npm run build`, and open `out/showcase/index.html`.

## Start

You must have a project with React 18 or later.

```sh
npm install github:andyqioe/facet-glisse
```

```tsx
import { Button, Room } from "facet";
import "facet/facet.css";

export function App() {
  return (
    <Room style={{ height: "100svh", display: "grid", placeContent: "center" }}>
      <Button>Start</Button>
    </Room>
  );
}
```

`facet` exports all of Glisse. It adds `Room`, `LAMPS` and the types `Lamp` and `RoomProps`. `facet.css` contains the tokens and the styles of Facet. Glisse adds its own styles to the page from its code.

## The room

A `Room` is a `div` with a canvas behind its children. When a prop changes, the light moves to its new place.

| Prop | Default | Effect |
| --- | --- | --- |
| `lamp` | `LAMPS.MORNING` | Where the lamp is, in degrees: `{ side, height }` |
| `power` | `1` | Brightness of the lamp. 0 is off. |
| `turn` | `80` | Turn of the crystal, in degrees |
| `on_turn` | | Lets the reader turn the crystal with the pointer |
| `fire` | `0.02` | Width of the colored fringes. 0 gives white light only. |
| `place` | `0.8` | Where the crystal stands, from the left edge (0) to the right edge (1) |
| `zoom` | `1.7` | Size of the crystal. At 1, it is about half as high as the room. |

## The glass

Five tokens make the glass of all parts. Change them on `:root`.

| Token | Default | Effect |
| --- | --- | --- |
| `--bend` | `2.8` | How far the edge of the glass moves the picture behind it |
| `--dispersion` | `2.4` | How far red light and blue light go apart |
| `--frost` | `2px` | Blur behind the glass |
| `--gain` | `0.5` | Share of the light that goes through the glass |
| `--corner_shape` | `round` | `round`, `squircle` or `bevel`. With `bevel`, all corners are cut like the crystal. A browser that cannot draw them shows round corners. |

[`design_system/README.md`](design_system/README.md) has the rules for the room, the glass, color, type, motion and words. [`examples`](examples) has one live example for each part, and [`examples/parts.json`](examples/parts.json) has the guide for each part.

## How it works

1. `room.tsx` is the React component. It gives a scene to `room_view.ts`: the lamp, and the position of the crystal.
2. `room_view.ts` keeps the picture correct. It moves the room to a new scene, and it stops when nothing moves. It draws nothing while the room is out of sight.
3. `painter.ts` has the one GPU context that all rooms of a page share. A browser permits only about 16 contexts.
4. `crystal.ts` cuts the crystal: a convex solid with 23 flat faces. `beams.ts` follows the light of the lamp through these faces, for red light and for blue light. Each path makes one beam with flat sides, thus `landing.ts` finds the exact corners of its shard.
5. `renderer.ts` draws the shards, the wall, the plinth and the crystal. For each pixel of the crystal, a shader follows a ray through the same faces.
6. Glisse reads the canvas of the room, because it has the attribute `data-glisse-backdrop`. Glisse then draws each piece of glass with its own shader.

**One change in Glisse.** Glisse 1.0.2 copies a canvas to the GPU again in each frame. `scripts/glisse_patch.mjs` changes one expression during the build, and Glisse then copies only a new picture. Thus a still page does not use the GPU. The build stops when Glisse is not the version that this change knows.

**Speed.** When ten frames in sequence are slow, `pace.ts` lowers the resolution of the room until the movement stops.

## Files

| Path | Contents |
| --- | --- |
| `src` | The room, in TypeScript, and its shaders, in GLSL |
| `styles/tokens.json` | The one source of all token values |
| `styles/facet.css` | The settings of Glisse for the light of the room, and the styles of the room and the cards |
| `examples` | One example for each part, and the text of its guide |
| `showcase` | The showcase page |
| `design_system` | The brand guide, and the cover of a Design System page |
| `scripts` | The build, and the pictures of this file |
| `tests` | The tests, and one page with all parts |
| `fonts` | Commissioner, with its license |

## Commands

| Command | Result |
| --- | --- |
| `npm run build` | Makes `dist`, `out/showcase` and `out/design_system` |
| `npm run check` | Examines the types |
| `npm test` | Runs 43 tests of the light, the crystal, the styles, the examples and the guides |
| `npm run test_browser` | Runs 15 tests in Chrome. Build first. Set `CHROME` if Chrome is not at `/usr/bin/google-chrome`. |
| `npm run screenshots` | Takes the pictures of this file again. Build first. |

## Checks and limits

- All 26 pages of the showcase work in Chrome at 1100 px and at 390 px. The room works again after the browser takes the GPU away. Without WebGL2, the wall is flat, and all controls work.
- The start page, the glass page, a slider and a menu work in WebKitGTK 2.52 and Firefox 162.
- Each label on glass has a contrast of 4.8 to 1 or more, also when the wall is in full light. The same is true for a reader who asks for more contrast.
- Nobody examined it yet with Safari on a Mac or an iPhone, with a real GPU, or with a screen reader.
- There is only a dark theme, because the room is dark.
- The props of Glisse keep their names in camelCase. The names of Facet are in snake_case.

## License

Facet has the [MIT license](LICENSE). It is not an official project of Glisse.

- [Glisse](https://github.com/0kzh/glisse) has the MIT license, Copyright (c) 2026 Kelvin Zhang. The build puts the text of this license at the top of each bundle.
- Commissioner has the [SIL Open Font License 1.1](fonts/OFL.txt).
