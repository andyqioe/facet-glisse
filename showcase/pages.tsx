/** All pages of the site, in the order of the sidebar. */

import type { ReactNode } from "react";
import type { Glass } from "./glass.ts";
import { GlassPage } from "./glass_page.tsx";
import { PartPage } from "./part_page.tsx";
import { find_address, PART_GROUPS, write_label } from "./parts.ts";
import { StartPage } from "./start_page.tsx";

/** What the reader set on the glass page. It changes all pages. */
export type Setting = { glass: Glass; set_glass: (glass: Glass) => void };

export type Page = { path: string; title: string; render: (setting: Setting) => ReactNode };

export const SECTIONS: { title: string; pages: Page[] }[] = [
  {
    title: "Start",
    pages: [
      { path: "/", title: "Introduction", render: () => <StartPage /> },
      { path: "/glass", title: "Set the glass", render: (setting) => <GlassPage {...setting} /> },
    ],
  },
  ...PART_GROUPS.map(({ group, parts }) => ({
    title: group,
    pages: parts.map((part) => ({
      path: find_address(part),
      title: write_label(part),
      render: () => <PartPage part={part} />,
    })),
  })),
];

export const PAGES = SECTIONS.flatMap((section) => section.pages);
