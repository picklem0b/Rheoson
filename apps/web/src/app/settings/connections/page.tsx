import { IconBrush, IconMicrophone2, IconMusic } from "@tabler/icons-react";

export const metadata = { title: "Connections" };

const catalogues = [
  {
    id: "audius",
    title: "Audius",
    note: "The home catalogue: the feed, Discover and full-length streams all come from here.",
    status: "Full length",
  },
  {
    id: "deezer",
    title: "Deezer",
    note: "Fills search with major-label releases, artists and albums. Plays the catalogue's 30-second preview.",
    status: "30s previews",
  },
  {
    id: "itunes",
    title: "iTunes",
    note: "Apple's public search API widens search further, with 30-second previews and full album data.",
    status: "30s previews",
  },
  {
    id: "jamendo",
    title: "Jamendo",
    note: "Creative Commons catalogue with full-length audio. Registered automatically when JAMENDO_CLIENT_ID is set.",
    status: "Needs key",
  },
];

const lyrics = [
  {
    id: "lrclib",
    title: "LRCLIB",
    note: "Plain and time-synced lyrics, crowdsourced — the first service tried.",
  },
  {
    id: "netease",
    title: "NetEase Cloud Music",
    note: "Wide international catalogue with synced lyrics and a translation line when one exists.",
  },
  {
    id: "ovh",
    title: "lyrics.ovh",
    note: "Plain-text fallback for the tracks the other two miss.",
  },
];

export default function ConnectionsPage() {
  return (
    <div className="settings-page flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Music catalogues
        </h2>
        <ul className="flex flex-col gap-2">
          {catalogues.map((connection) => (
            <li
              key={connection.id}
              className="flex items-center gap-3 rounded-xl border border-border/60 pane px-3 py-2.5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
                <IconMusic aria-hidden stroke={1.6} className="size-[18px]" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{connection.title}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">
                  {connection.note}
                </span>
              </span>

              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                  connection.status === "Full length"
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
          Search asks every catalogue at once and keeps the first copy of a song, so Audius audio
          wins when it has the track and a preview fills the gap when it does not.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Lyrics
        </h2>
        <ul className="flex flex-col gap-2">
          {lyrics.map((service) => (
            <li
              key={service.id}
              className="flex items-center gap-3 rounded-xl border border-border/60 pane px-3 py-2.5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
                <IconMicrophone2 aria-hidden stroke={1.6} className="size-[18px]" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{service.title}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">
                  {service.note}
                </span>
              </span>

              <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                Free
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-dashed border-border/60 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        <IconBrush aria-hidden stroke={1.6} className="mt-0.5 size-4 shrink-0" />
        Artwork is always served by the catalogue&apos;s own CDN and never re-hosted here.
      </p>
    </div>
  );
}
