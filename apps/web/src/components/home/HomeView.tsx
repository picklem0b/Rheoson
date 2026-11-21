"use client";

import type { Album, Track } from "@music/providers";
import { IconArrowRight, IconChevronDown, IconChevronUp, IconDisc } from "@tabler/icons-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { usePreferences } from "@/hooks/usePreferences";
import { usePreviewPlayer, useRecentTracks } from "@/hooks/usePreviewPlayer";
import { readRecentTracks } from "@/lib/recentTracks";

import { AlbumCard } from "./AlbumCard";
import { HomeRow } from "./HomeRow";

type HomePayload = {
  trending?: Track[];
  recommended?: Track[];
  albums?: Album[];
  albumArtist?: string;
  error?: string;
};

type Status = "loading" | "ready" | "error";

const PREVIEW_COUNT = 4;

function uniqueValues<T>(values: T[]): T[] {
  const seen = new Set<T>();

  return values.filter((value) => {
    if (seen.has(value)) {
      return false;
    }

    seen.add(value);

    return true;
  });
}

/**
 * A song is a row, never a cover: artwork on the left, words beside it. Four
 * rows read as a shelf; the rest arrive on demand with a fade and an icon, so
 * the feed stays short for someone who is only passing through.
 */
function SongList({
  title,
  tracks,
  loading = false,
  empty,
  layout = "rows",
}: {
  title: string;
  tracks: Track[];
  loading?: boolean;
  empty?: ReactNode;
  layout?: "rows" | "grid";
}) {
  const [expanded, setExpanded] = useState(false);
  /* Hidden tracks stay in the list as disabled rows so they can be re-enabled. */
  const visible = tracks;
  const shown = expanded ? visible : visible.slice(0, PREVIEW_COUNT);
  const remaining = visible.length - shown.length;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h2 className="truncate text-[15px] font-semibold tracking-tight">{title}</h2>
        {visible.length > 0 ? (
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {visible.length}
          </span>
        ) : null}
      </div>

      {loading && tracks.length === 0 ? (
        <ul aria-hidden className="flex flex-col gap-2">
          {[0, 1, 2].map((row) => (
            <li
              key={row}
              className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/30 p-2"
            >
              <span className="size-12 shrink-0 animate-pulse rounded-xl bg-secondary" />
              <span className="flex-1 space-y-2">
                <span className="block h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
                <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-secondary/70" />
              </span>
            </li>
          ))}
        </ul>
      ) : visible.length > 0 ? (
        <>
          <ul className={layout === "grid" ? "grid grid-cols-2 gap-2" : "flex flex-col gap-2"}>
            {shown.map((track, position) => (
              <TrackRow
                key={track.id}
                track={track}
                queue={visible}
                compact={layout === "grid"}
                className={
                  position >= PREVIEW_COUNT
                    ? "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300"
                    : ""
                }
              />
            ))}
          </ul>

          {visible.length > PREVIEW_COUNT ? (
            <div className="relative mt-1 flex justify-center">
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-8 -top-6 h-6 bg-gradient-to-t from-background to-transparent"
              />
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                className="relative inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {expanded ? (
                  <IconChevronUp aria-hidden stroke={2.2} className="size-3.5" />
                ) : (
                  <IconChevronDown aria-hidden stroke={2.2} className="size-3.5" />
                )}
                {expanded ? "Show less" : `Load ${remaining} more`}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        empty
      )}
    </section>
  );
}

export function HomeView() {
  const recents = useRecentTracks();
  const { error: playerError } = usePreviewPlayer();
  const { preferences } = usePreferences();
  const [status, setStatus] = useState<Status>("loading");
  const [payload, setPayload] = useState<HomePayload>({});
  const [attempt, setAttempt] = useState(0);

  /* Seed the catalogue request once, from the history that existed when the tab
     opened. Playing a track updates the recents rail in place but must not
     refetch and reshuffle the other rows underneath the reader. Picks switched
     off send no seeds at all, so the catalogue answers with its own list. */
  const [seed] = useState(() => (preferences.personalisedPicks ? readRecentTracks() : []));
  const seedArtists = uniqueValues(seed.map((track) => track.artist));
  const seedArtistIds = uniqueValues(
    seed.map((track) => track.artistId).filter((id): id is string => Boolean(id)),
  );
  const namesKey = seedArtists.join("|");
  const idsKey = seedArtistIds.join("|");

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    const names = namesKey.length > 0 ? namesKey.split("|") : [];
    const ids = idsKey.length > 0 ? idsKey.split("|") : [];

    for (const name of names) {
      query.append("artist", name);
    }

    for (const id of ids) {
      query.append("artistId", id);
    }

    /* A retry has to differ from the cached, failed request. */
    if (attempt > 0) {
      query.set("retry", String(attempt));
    }

    setStatus("loading");

    fetch(`/api/home?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as HomePayload | null;

        if (!response.ok) {
          throw new Error(body?.error ?? "The catalogue did not answer.");
        }

        setPayload(body ?? {});
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") {
          return;
        }

        setPayload({
          error: cause instanceof Error ? cause.message : "The catalogue did not answer.",
        });
        setStatus("error");
      });

    return () => controller.abort();
  }, [idsKey, namesKey, attempt]);

  const trending = payload.trending ?? [];
  const recommended = payload.recommended ?? [];
  const albums = payload.albums ?? [];
  const loading = status === "loading";

  return (
    <div className="flex flex-col gap-7">
      <h1 className="sr-only">Home</h1>

      {playerError ? (
        <p
          role="status"
          className="rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground"
        >
          {playerError}
        </p>
      ) : null}

      <SongList
        title="Recently listened"
        tracks={recents}
        layout="grid"
        empty={
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/60 px-3 py-4">
            <IconDisc aria-hidden stroke={1.6} className="size-6 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Nothing played yet. Tap any track and it lands here.
            </p>
            <Link
              href="/search"
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Search
              <IconArrowRight aria-hidden stroke={1.8} className="size-3.5" />
            </Link>
          </div>
        }
      />

      {status === "error" ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-border/60 bg-card/50 px-3 py-4">
          <p className="text-sm font-medium">The catalogue is having a moment.</p>
          <p className="text-xs text-muted-foreground">
            {payload.error ?? "Nothing came back from Audius."}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Try again
          </button>
        </div>
      ) : null}

      <SongList title="Trending now" tracks={trending.slice(0, 12)} loading={loading} />

      <SongList
        title={preferences.personalisedPicks ? "Recommended for you" : "Fresh from the catalogue"}
        tracks={recommended.slice(0, 12)}
        loading={loading}
      />

      {albums.length > 0 && payload.albumArtist ? (
        <HomeRow title={`More of ${payload.albumArtist}`}>
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </HomeRow>
      ) : null}
    </div>
  );
}
