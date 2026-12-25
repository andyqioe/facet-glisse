import {
  Room,
  ScrollArea,
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Toolbar,
  ToolbarTitle,
} from "facet";
import { Fragment, useEffect, useInsertionEffect, useLayoutEffect, useState } from "react";
import { FIRST_GLASS, list_tokens } from "./glass.ts";
import type { Glass } from "./glass.ts";
import { PAGES, SECTIONS } from "./pages.tsx";
import type { Page } from "./pages.tsx";
import { link_to, use_path } from "./router.ts";

const NARROW_PX = 900;
const GLISSE_ITEM = { label: "Glisse on the web", icon: <>Glisse docs</>, href: "https://glisse.kelvinzhang.ca/", target: "_blank" };

export function App() {
  const [glass, set_glass] = useState(FIRST_GLASS);
  const path = use_path();
  const page = PAGES.find((each) => each.path === path) ?? PAGES[0];
  _use_tokens(glass);
  useEffect(() => {
    document.title = `${page.title} · Facet`;
    scrollTo(0, 0);
  }, [page]);
  return (
    <SidebarProvider className="site" breakpoint={NARROW_PX} defaultOpen={innerWidth >= NARROW_PX}>
      <Room className="side_room" aria-hidden="true" turn={24} zoom={0.8} place={1.7} />
      <Navigation path={page.path} />
      <SidebarInset>
        <Fragment key={page.path}>
          <Bar page={page} />
          <div className="page">
            {page.render({ glass, set_glass })}
            <Pager page={page} />
          </div>
        </Fragment>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** The parts read the tokens when React shows them. Thus the tokens must change before that. */
function _use_tokens(glass: Glass): void {
  useInsertionEffect(() => {
    list_tokens(glass).forEach(([name, value]) => document.body.style.setProperty(name, value));
  }, [glass]);
}

function Navigation({ path }: { path: string }) {
  const [query, set_query] = useState("");
  const sections = SECTIONS.map((section) => ({ ...section, pages: _find_pages(section.pages, query) }));
  const found = sections.filter((section) => section.pages.length > 0);
  return (
    <Sidebar aria-label="Pages" value={path}>
      <SidebarHeader>
        <div className="brand">
          <a className="text_subhead" href={link_to("/")}>
            Facet
          </a>
          <SidebarTrigger />
        </div>
        <SearchField aria-label="Find a page" placeholder="Find a page" value={query} onValueChange={set_query} />
      </SidebarHeader>
      <ScrollArea bar="102px">
        <SidebarContent>
          {found.map(({ title, pages }) => (
            <SidebarGroup key={title}>
              <SidebarGroupLabel>{title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {pages.map((page) => (
                    <SidebarMenuItem key={page.path}>
                      <SidebarMenuButton value={page.path} render={<a href={link_to(page.path)} />}>
                        <span>{page.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
          {found.length === 0 ? <p className="text_note">No page has this name.</p> : null}
        </SidebarContent>
      </ScrollArea>
    </Sidebar>
  );
}

function _find_pages(pages: Page[], query: string): Page[] {
  return pages.filter((page) => page.title.toLowerCase().includes(query.trim().toLowerCase()));
}

function Pager({ page }: { page: Page }) {
  const place = PAGES.indexOf(page);
  const links = [
    { label: "Previous", target: PAGES[place - 1] },
    { label: "Next", target: PAGES[place + 1] },
  ];
  return (
    <nav className="pager" aria-label="Pages before and after">
      {links.map(({ label, target }) =>
        target ? (
          <a key={label} href={link_to(target.path)}>
            <span className="text_note">{label}</span>
            {target.title}
          </a>
        ) : (
          <span key={label} />
        ),
      )}
    </nav>
  );
}

/** The name of the page comes into the bar when its large title goes up below the bar. */
function Bar({ page }: { page: Page }) {
  const [has_passed, set_passed] = useState(false);
  useLayoutEffect(() => {
    const title = document.querySelector(".page h1") as HTMLElement;
    const watcher = new IntersectionObserver(([entry]) => set_passed(!entry.isIntersecting), { rootMargin: "-56px 0px 0px" });
    watcher.observe(title);
    return () => watcher.disconnect();
  }, []);
  return (
    <Toolbar
      className="site_bar"
      aria-label="Site"
      items={[
        <ToolbarTitle key="title" className="site_title" data-shown={has_passed || undefined} aria-hidden={!has_passed} title={page.title} />,
        "spacer",
        [GLISSE_ITEM],
      ]}
    />
  );
}
