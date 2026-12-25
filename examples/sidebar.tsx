import {
  Room,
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
} from "facet";
import { useState } from "react";
import { CRYSTAL } from "./icons";

const SIDES = [
  { value: "80", label: "Front" },
  { value: "170", label: "Right side" },
  { value: "260", label: "Back" },
  { value: "350", label: "Left side" },
];

export default function Example() {
  const [turn, set_turn] = useState<string | null>("80");
  return (
    <Room turn={Number(turn)}>
      <SidebarProvider breakpoint={0} shortcut={false} style={{ height: 272, minHeight: 0 }}>
        <Sidebar aria-label="Crystal" value={turn} onValueChange={set_turn}>
          <SidebarHeader>
            <SidebarTrigger />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Sides of the crystal</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {SIDES.map(({ value, label }) => (
                    <SidebarMenuItem key={value}>
                      <SidebarMenuButton value={value}>
                        {CRYSTAL}
                        <span>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset />
      </SidebarProvider>
    </Room>
  );
}
