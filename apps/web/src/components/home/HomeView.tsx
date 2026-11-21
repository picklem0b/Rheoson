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
import { SectionHeading } from "./SectionHeading";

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

/** The dateline is set on the client so the server and the reader never disagree. */
function useDateline() {
  const [line, setLine] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const day = Math.floor(
      (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000,
    );
    const date = new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(now);

    setLine(`Edition ${String(day).padStart(3, "0")} · ${date}`);
  }, []);

  return line;
}

/**
 * A song is a ruled row, never a cover: artwork on the left, words beside it.
 * Four rows read as a column; the rest arrive on demand, so the issue stays
 * short for someone who is only passing through.
 */
function SongList({
  index,
  title,
  tracks,
  loading = false,
  empty,
  layout = "rows",
}: {
  index: string;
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
    <section className="flex flex-col gap-3">
      <SectionHeading
        index={index}
        title={title}
        meta={visible.length > 0 ? String(visible.length).padStart(2, "0") : undefined}
      />

      {loading && tracks.length === 0 ? (
        <ul aria-hidden className="flex flex-col">
          {[0, 1, 2].map((row) => (
            <li key={row} className="flex items-center gap-3 border-b border-border/60 py-2.5">
              <span className="size-11 shrink-0 animate-pulse rounded-[2px] bg-secondary" />
              <span className="flex-1 space-y-2">
                <span className="block h-3 w-1/2 animate-pulse rounded-[1px] bg-secondary" />
                <span className="block h-2.5 w-1/3 animate-pulse rounded-[1px] bg-secondary/70" />
              </span>
            </li>
          ))}
        </ul>
      ) : visible.length > 0 ? (
        <>
          <ul className={layout === "grid" ? "grid grid-cols-2 gap-x-4 gap-y-0" : "flex flex-col"}>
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
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="mt-1 inline-flex items-center gap-2 self-start border-b border-foreground/40 pb-1 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {expanded ? (
                <IconChevronUp aria-hidden stroke={2} className="size-3.5" />
              ) : (
                <IconChevronDown aria-hidden stroke={2} className="size-3.5" />
              )}
              <span className="eyebrow text-[9px] tracking-[0.16em] text-inherit">
                {expanded ? "Fold the list" : `Read on · ${remaining} more`}
              </span>
            </button>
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
  const { track, playingId, error: playerError } = usePreviewPlayer();
  const { preferences } = usePreferences();
  const dateline = useDateline();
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
    <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start lg:gap-12">
      <h1 className="sr-only">Home</h1>

      {/* The masthead is the issue: dateline, headline, deck and the record
          currently on the turntable. */}
      <header className="flex flex-col gap-4 border-b-2 border-foreground/70 pt-1 pb-5 lg:sticky lg:top-20">
        {/* Two ruled lines rather than one row: the desktop column is narrow
            enough that a long dateline and the on-air state would collide. */}
        <div className="flex flex-col gap-1.5">
          <p className="eyebrow">{dateline ?? "Today's edition"}</p>
          <span className="eyebrow flex items-center gap-1.5 text-primary">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            {track ? (playingId === track.id ? "On air" : "Paused") : "Standing by"}
          </span>
        </div>

        <h2 className="max-w-lg font-display text-[clamp(2.1rem,8.5vw,3rem)] leading-[0.92] tracking-[-0.02em] text-balance lg:text-[2.3rem]">
          Every song is a <em className="text-primary">rumour</em> worth following.
        </h2>

        <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
          A free player for the open catalogue. No account, no ads, no paywall — just the record and
          the room it fills.
        </p>

        {track ? (
          <Link
            href="/nowplaying"
            className="group flex items-center gap-3 border-t border-border/70 pt-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <span className="relative size-11 shrink-0 overflow-hidden rounded-[2px] border border-foreground/25 bg-secondary">
              {track.artworkUrl ? (
                // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                <img src={track.artworkUrl} alt="" className="size-full object-cover" />
              ) : (
                <span className="grid size-full place-items-center text-muted-foreground">
                  <IconDisc aria-hidden className="size-4" />
                </span>
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="eyebrow block">Now spinning</span>
              <span className="mt-0.5 block truncate font-display text-[19px] leading-tight">
                {track.title}
              </span>
              <span className="eyebrow mt-0.5 block truncate">{track.artist}</span>
            </span>

            <IconArrowRight
              aria-hidden
              stroke={1.8}
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
            />
          </Link>
        ) : null}

        <p className="eyebrow hidden text-[8px] tracking-[0.16em] lg:block">
          Set in Instrument · Printed in your browser
        </p>
      </header>

      <div className="flex min-w-0 flex-col gap-8">
        {playerError ? (
          <p
            role="status"
            className="border-l-2 border-primary pl-3 text-[11px] leading-relaxed text-muted-foreground"
          >
            {playerError}
          </p>
        ) : null}

        <SongList
          index="01"
          title="Recently listened"
          tracks={recents}
          layout="grid"
          empty={
            <div className="flex items-center gap-3 border border-dashed border-foreground/30 px-3 py-4">
              <IconDisc
                aria-hidden
                stroke={1.6}
                className="size-6 shrink-0 text-muted-foreground"
              />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Nothing played yet. The first record lands here.
              </p>
              <Link
                href="/search"
                className="eyebrow ml-auto inline-flex shrink-0 items-center gap-1 border-b border-foreground/40 pb-0.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                Search
                <IconArrowRight aria-hidden stroke={1.8} className="size-3" />
              </Link>
            </div>
          }
        />

        {status === "error" ? (
          <div className="flex flex-col items-start gap-1.5 border-l-2 border-destructive pl-3">
            <p className="font-display text-[19px] leading-tight">The wire is down.</p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {payload.error ?? "Nothing came back from Audius."}
            </p>
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="eyebrow mt-1 border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Try the line again
            </button>
          </div>
        ) : null}

        <SongList
          index="02"
          title="Trending now"
          tracks={trending.slice(0, 12)}
          loading={loading}
        />

        <SongList
          index="03"
          title={preferences.personalisedPicks ? "Recommended for you" : "Fresh from the catalogue"}
          tracks={recommended.slice(0, 12)}
          loading={loading}
        />

        {albums.length > 0 && payload.albumArtist ? (
          <HomeRow index="04" title={`More of ${payload.albumArtist}`}>
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </HomeRow>
        ) : null}
      </div>
    </div>
  );
}
