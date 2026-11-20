import { IconBrush, IconMusic, IconPhoto } from "@tabler/icons-react";

import { SettingsHeader } from "@/components/settings/SettingsHeader";

export const metadata = { title: "Connections" };

const connections = [
  {
    id: "audius",
    title: "Audius",
    note: "The active catalogue: search, artwork and streams all come from here.",
    icon: IconMusic,
    status: "Active",
  },
  {
    id: "jamendo",
    title: "Jamendo",
    note: "Adapter written but deliberately switched off so the free-tier budget is not split.",
    icon: IconMusic,
    status: "Off",
  },
  {
    id: "pexels",
    title: "Pexels",
    note: "Mood photography for the Discover backdrop, arriving with that tab.",
    icon: IconPhoto,
    status: "Later",
  },
  {
    id: "visuals",
    title: "Artwork",
    note: "Reel and track artwork is served by the catalogue's own CDN, never re-hosted here.",
    icon: IconBrush,
    status: "Built in",
  },
];

export default function ConnectionsPage() {
  return (
    <div className="flex flex-col gap-6">
      <SettingsHeader
        title="Connections"
        description="Where the music and the imagery come from. One catalogue runs at a time while free tiers are being measured."
      />

      <ul className="flex flex-col gap-2">
        {connections.map((connection) => (
          <li
            key={connection.id}
            className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
              <connection.icon aria-hidden stroke={1.6} className="size-[18px]" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{connection.title}</span>
              <span className="block text-xs leading-relaxed text-muted-foreground">
                {connection.note}
              </span>
            </span>

            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                connection.status === "Active"
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {connection.status}
            </span>
          </li>
        ))}
      </ul>

      <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        Switching the active catalogue is a one-line change in the provider registry, not a setting
        — that keeps a stray click from burning a monthly request budget.
      </p>
    </div>
  );
}
