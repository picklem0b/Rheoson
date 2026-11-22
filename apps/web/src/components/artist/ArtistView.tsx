"use client";

import type { Album, Artist, Track } from "@music/providers";
import {
  IconArrowsShuffle,
  IconCheck,
  IconMapPin,
  IconPlaylistAdd,
  IconUserCheck,
  IconUserCircle,
  IconUserPlus,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { AlbumCard } from "@/components/home/AlbumCard";
import { TrackRow } from "@/components/search/TrackRow";
import { useFollows } from "@/hooks/useFollows";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { enqueueTracks, playQueue, toggleShuffle } from "@/lib/previewPlayer";

type ArtistPayload = {
  artist?: Artist;
  tracks?: Track[];
  albums?: Album[];
  error?: string;
};

type Status = "loading" | "ready" | "error";

function compact(value: number | undefined): string | null {
  if (typeof value !== "number") {
    return null;
  }

  if (value < 1000) {
    return String(value);
  }

  if (value < 1_000_000) {
    return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0)}K`;
  }

  return `${(value / 1_000_000).toFixed(1)}M`;
}

export function ArtistView({ artistId }: { artistId: string }) {
  const { shuffle } = usePreviewPlayer();
  const { isFollowing, toggle } = useFollows();
  const following = isFollowing(artistId);
  const [payload, setPayload] = useState<ArtistPayload>({});
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setStatus("loading");

    const query = attempt > 0 ? `?retry=${attempt}` : "";

    fetch(`/api/artist/${encodeURIComponent(artistId)}${query}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as ArtistPayload | null;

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
  }, [artistId, attempt]);

  const artist = payload.artist;
  const tracks = payload.tracks ?? [];
  const albums = payload.albums ?? [];
  const name = artist?.name ?? tracks[0]?.artist ?? "Artist";

  function playShuffled() {
    if (tracks.length === 0) {
      return;
    }

    if (!shuffle) {
      toggleShuffle();
    }

    playQueue(tracks, Math.floor(Math.random() * tracks.length));
  }

  function queueEverything() {
    enqueueTracks(tracks);
    setQueued(tracks.length);
  }

  const stats = [
    { label: "Followers", value: compact(artist?.followerCount) },
    { label: "Following", value: compact(artist?.followingCount) },
    { label: "Tracks", value: compact(artist?.trackCount) ?? compact(tracks.length) },
    { label: "Releases", value: compact(artist?.albumCount) ?? compact(albums.length) },
  ].filter((entry): entry is { label: string; value: string } => Boolean(entry.value));

  return (
    <div className="flex flex-col gap-7">
      <section className="relative isolate overflow-hidden border-b-2 border-foreground/70 pb-5">
        {artist?.coverArtworkUrl ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {/* biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts */}
            <img
              src={artist.coverArtworkUrl}
              alt=""
              className="size-full object-cover opacity-20 grayscale"
            />
            <div className="absolute inset-0 bg-background/60" />
          </div>
        ) : null}

        <p className="eyebrow flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          Artist file
        </p>

        <div className="mt-3 flex items-start gap-4">
          <span className="grid size-[5.5rem] shrink-0 place-items-center overflow-hidden rounded-[2px] border border-foreground/35 bg-secondary shadow-[5px_5px_0_0_var(--border)]">
            {artist?.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img src={artist.artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconUserCircle aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 font-display text-[30px] leading-[1.02] tracking-[-0.02em]">
              <span className="truncate">{name}</span>
              {artist?.verified ? (
                <IconCheck
                  aria-label="Verified artist"
                  stroke={2.4}
                  className="size-4 shrink-0 rounded-full bg-primary p-0.5 text-primary-foreground"
                />
              ) : null}
            </h1>

            <p className="eyebrow mt-1.5 truncate">
              {artist?.handle ? `@${artist.handle}` : "Open catalogue"}
            </p>

            {artist?.location ? (
              <p className="eyebrow mt-1 flex items-center gap-1 truncate">
                <IconMapPin aria-hidden stroke={1.8} className="size-3 shrink-0" />
                {artist.location}
              </p>
            ) : null}
          </div>
        </div>

        {stats.length > 0 ? (
          <dl className="mt-4 grid grid-cols-4 border-y border-border/70 [&>*:last-child]:border-r-0">
            {stats.map((stat) => (
              <div key={stat.label} className="border-r border-border/70 px-1 py-2.5 text-center">
                <dt className="eyebrow text-[8px]">{stat.label}</dt>
                <dd className="mt-0.5 font-display text-[19px] leading-none tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {artist?.bio ? (
          <p className="mt-3 max-w-prose text-[12px] leading-relaxed text-muted-foreground">
            {artist.bio}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {artist ? (
            <button
              type="button"
              onClick={() => toggle(artist)}
              aria-pressed={following}
              className={`eyebrow inline-flex items-center gap-1.5 rounded-[2px] px-3 py-2 text-[9px] outline-none transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 ${
                following
                  ? "border border-foreground/30 bg-secondary text-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {following ? (
                <IconUserCheck aria-hidden stroke={2} className="size-3.5" />
              ) : (
                <IconUserPlus aria-hidden stroke={2} className="size-3.5" />
              )}
              {following ? "Following" : "Follow"}
            </button>
          ) : null}

          <button
            type="button"
            onClick={playShuffled}
            disabled={tracks.length === 0}
            className="eyebrow inline-flex items-center gap-1.5 rounded-[2px] border border-foreground/30 px-3 py-2 text-[9px] outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconArrowsShuffle aria-hidden stroke={1.9} className="size-3.5" />
            Shuffle
          </button>

          <button
            type="button"
            onClick={queueEverything}
            disabled={tracks.length === 0}
            className="eyebrow inline-flex items-center gap-1.5 rounded-[2px] border border-foreground/30 px-3 py-2 text-[9px] outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconPlaylistAdd aria-hidden stroke={1.9} className="size-3.5" />
            Add all to queue
          </button>
        </div>

        <p aria-live="polite" className="eyebrow mt-2 min-h-3 text-[8px] text-muted-foreground">
          {queued > 0
            ? `${queued} ${queued === 1 ? "track" : "tracks"} added behind what is playing.`
            : ""}
        </p>
      </section>

      {status === "error" ? (
        <div className="flex flex-col items-start gap-1.5 border-l-2 border-destructive pl-3">
          <p className="font-display text-[19px] leading-tight">
            The catalogue is having a moment.
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">{payload.error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="eyebrow mt-1 border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Try the line again
          </button>
        </div>
      ) : null}

      <section className="flex flex-col">
        <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
          <h2 className="font-display text-[21px] leading-none">Popular tracks</h2>
          <span className="eyebrow">{tracks.length ? "Most played" : "—"}</span>
        </div>

        {status === "loading" ? (
          <ul className="flex flex-col" aria-busy>
            {[0, 1, 2, 3].map((row) => (
              <li key={row} className="flex items-center gap-3 border-b border-border/70 py-2.5">
                <span className="size-10 shrink-0 animate-pulse bg-secondary" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
                  <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-secondary/70" />
                </span>
              </li>
            ))}
          </ul>
        ) : tracks.length > 0 ? (
          <ul className="flex flex-col">
            {tracks.map((track) => (
              <TrackRow key={track.id} track={track} queue={tracks} />
            ))}
          </ul>
        ) : (
          <p
            role="status"
            className="border-b border-border/70 py-4 text-[12px] text-muted-foreground"
          >
            No tracks came back for this artist.
          </p>
        )}
      </section>

      {albums.length > 0 ? (
        <section className="flex flex-col">
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/55 pb-1.5">
            <h2 className="font-display text-[21px] leading-none">Releases</h2>
            <span className="eyebrow">{albums.length}</span>
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
