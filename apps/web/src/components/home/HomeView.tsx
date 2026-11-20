"use client";

import type { Album, Track } from "@music/providers";
import { IconArrowRight, IconDisc } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { usePreviewPlayer, useRecentTracks } from "@/hooks/usePreviewPlayer";
import { readRecentTracks } from "@/lib/recentTracks";

import { AlbumCard } from "./AlbumCard";
import { HomeRow } from "./HomeRow";
import { TrackCard } from "./TrackCard";

type HomePayload = {
  trending?: Track[];
  recommended?: Track[];
  albums?: Album[];
  albumArtist?: string;
  error?: string;
};

type Status = "loading" | "ready" | "error";

const skeletonIds = ["one", "two", "three", "four", "five"] as const;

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

function RailSkeleton({ count }: { count: number }) {
  return (
    <>
      {skeletonIds.slice(0, count).map((id) => (
        <div key={id} className="w-[9.5rem] shrink-0">
          <div className="aspect-square animate-pulse rounded-xl bg-secondary" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-secondary" />
          <div className="mt-1.5 h-2.5 w-3/5 animate-pulse rounded bg-secondary" />
        </div>
      ))}
    </>
  );
}

export function HomeView() {
  const recents = useRecentTracks();
  const { error: playerError } = usePreviewPlayer();
  const [status, setStatus] = useState<Status>("loading");
  const [payload, setPayload] = useState<HomePayload>({});
  const [attempt, setAttempt] = useState(0);

  /* Seed the catalogue request once, from the history that existed when the tab
     opened. Playing a track updates the recents rail in place but must not
     refetch and reshuffle the other rows underneath the reader. */
  const [seed] = useState(() => readRecentTracks());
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

      <HomeRow title="Recently listened">
        {recents.length > 0 ? (
          recents.map((track) => (
            <TrackCard key={`recent-${track.id}`} track={track} queue={recents} />
          ))
        ) : (
          <div className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border/60 px-3 py-4">
            <IconDisc aria-hidden stroke={1.6} className="size-6 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Nothing played yet. Press play on any track and it lands here.
            </p>
            <Link
              href="/search"
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Search
              <IconArrowRight aria-hidden stroke={1.8} className="size-3.5" />
            </Link>
          </div>
        )}
      </HomeRow>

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

      <HomeRow title="Trending now">
        {loading && trending.length === 0 ? (
          <RailSkeleton count={5} />
        ) : (
          trending.map((track) => <TrackCard key={track.id} track={track} queue={trending} />)
        )}
      </HomeRow>

      <HomeRow title="Recommended for you">
        {loading && recommended.length === 0 ? (
          <RailSkeleton count={5} />
        ) : (
          recommended.map((track) => (
            <TrackCard key={`rec-${track.id}`} track={track} queue={recommended} />
          ))
        )}
      </HomeRow>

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
