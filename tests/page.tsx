/** One room with one of each part. The browser tests open this page. */

import {
  Button,
  Checkbox,
  Combobox,
  Glass,
  Input,
  LAMPS,
  Menu,
  Progress,
  RadioGroup,
  Room,
  SearchField,
  SegmentedControl,
  Select,
  Slider,
  Spinner,
  Stepper,
  Switch,
  TabBar,
  Toolbar,
  ToolbarTitle,
} from "facet";
import { createRoot } from "react-dom/client";
import { useState } from "react";

const HOME = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
  </svg>
);
const WINGS = [
  { value: "north", label: "North wing" },
  { value: "south", label: "South wing" },
];
const DAYS = [
  { value: "morning", label: "Morning" },
  { value: "noon", label: "Noon" },
  { value: "evening", label: "Evening" },
];

function Page() {
  const [turn, set_turn] = useState(80);
  const [lamp, set_lamp] = useState(LAMPS.MORNING);
  Object.assign(window, { set_turn, set_lamp, LAMPS });
  return (
    <Room id="room" lamp={lamp} turn={turn} on_turn={set_turn} place={0.6} zoom={1.4} style={{ height: 620 }}>
      <div id="parts">
        <Toolbar
          aria-label="Library"
          items={[
            [{ label: "Home", icon: HOME }],
            <Glass key="title" style={{ borderRadius: 18, padding: "2px 16px" }}>
              <ToolbarTitle title="Facet" subtitle="23 parts" />
            </Glass>,
            "spacer",
            <SearchField key="search" aria-label="Search" />,
          ]}
        />
        <div>
          <Button>Cancel</Button>
          <Button variant="filled">Continue</Button>
          <Button destructive>Delete</Button>
          <Button disabled>Closed</Button>
          <Button loading>Wait</Button>
          <Button icon={HOME} aria-label="Home" />
        </div>
        <div>
          <Switch aria-label="Lamp" defaultChecked />
          <SegmentedControl aria-label="Time" items={DAYS} defaultValue="morning" />
          <TabBar aria-label="Pages" items={DAYS.map((day) => ({ ...day, icon: HOME }))} defaultValue="noon" />
        </div>
        <div>
          <div style={{ width: 200 }}>
            <Slider aria-label="Height" defaultValue={40} />
          </div>
          <Input aria-label="Name" defaultValue="Crystal" style={{ width: 160 }} />
          <Select aria-label="Wing" items={WINGS} />
          <Stepper aria-label="Guests" defaultValue={2} />
          <Combobox aria-label="Room" items={WINGS} style={{ width: 180 }} />
        </div>
        <Glass style={{ borderRadius: 24, padding: 20, display: "flex", gap: 20, alignItems: "center", width: "fit-content" }}>
          <span>Text on a card</span>
          <Checkbox aria-label="Prisms" defaultChecked />
          <RadioGroup aria-label="Tour" defaultValue="north" items={WINGS} />
          <Progress aria-label="Load" value={0.6} style={{ width: 120 }} />
          <Spinner />
          <Menu aria-label="More" items={[{ label: "Rename" }, "separator", { label: "Delete", destructive: true }]} />
        </Glass>
      </div>
    </Room>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
