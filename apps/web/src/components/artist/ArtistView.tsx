"use client";

import type { Album, Artist, Track } from "@music/providers";
import {
  IconArrowsShuffle,
  IconCheck,
  IconDisc,
  IconMapPin,
  IconMusic,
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
type ArtistTab = "tracks" | "releases";

const BIO_LIMIT = 150;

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
  const [tab, setTab] = useState<ArtistTab>("tracks");
  const [bioOpen, setBioOpen] = useState(false);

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
  const bio = artist?.bio?.trim() ?? "";
  const longBio = bio.length > BIO_LIMIT;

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
    { label: "Tracks", value: compact(artist?.trackCount) ?? compact(tracks.length) },
    { label: "Followers", value: compact(artist?.followerCount) },
    { label: "Following", value: compact(artist?.followingCount) },
  ].filter((entry): entry is { label: string; value: string } => Boolean(entry.value));

  const tabs: { id: ArtistTab; label: string; count: number; icon: typeof IconMusic }[] = [
    { id: "tracks", label: "Tracks", count: tracks.length, icon: IconMusic },
    { id: "releases", label: "Releases", count: albums.length, icon: IconDisc },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col">
        {/* The cover runs edge to edge and the portrait sits half over it, the
            way an artist page is cut. */}
        <div className="relative -mx-3 -mt-4 h-40 overflow-hidden bg-secondary sm:h-52 lg:-mx-8 lg:-mt-6 lg:h-60">
          {artist?.coverArtworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={artist.coverArtworkUrl} alt="" className="size-full object-cover" />
          ) : artist?.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img
              src={artist.artworkUrl}
              alt=""
              className="size-full scale-110 object-cover blur-xl saturate-125"
            />
          ) : null}

          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent"
          />
          <span className="eyebrow absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-[4px] bg-background/85 px-2 py-1 text-[8px] tracking-[0.18em] text-foreground backdrop-blur">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            Artist file
          </span>
        </div>

        <div className="flex flex-col px-0.5">
          <div className="-mt-12 flex items-end justify-between gap-3 sm:-mt-14">
            <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-background bg-secondary shadow-[var(--shadow-lift)] ring-1 ring-foreground/10 sm:size-28">
              {artist?.artworkUrl ? (
                // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                <img src={artist.artworkUrl} alt="" className="size-full object-cover" />
              ) : (
                <IconUserCircle
                  aria-hidden
                  stroke={1.4}
                  className="size-10 text-muted-foreground"
                />
              )}
            </span>

            {artist ? (
              <button
                type="button"
                onClick={() => toggle(artist)}
                aria-pressed={following}
                className={`eyebrow mb-1 inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-[9px] outline-none transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  following
                    ? "border-foreground/30 bg-secondary text-foreground"
                    : "border-primary/60 text-primary hover:bg-primary hover:text-primary-foreground"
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
          </div>

          <h1 className="mt-3 flex items-center gap-2 font-display text-[clamp(1.9rem,7vw,2.6rem)] leading-[1.02] tracking-[-0.025em]">
            <span className="truncate">{name}</span>
            {artist?.verified ? (
              <IconCheck
                aria-label="Verified artist"
                stroke={2.6}
                className="size-[18px] shrink-0 rounded-full bg-primary p-0.5 text-primary-foreground"
              />
            ) : null}
          </h1>

          <p className="eyebrow mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px]">
            <span className="truncate">
              {artist?.handle ? `@${artist.handle}` : "Open catalogue"}
            </span>
            {artist?.location ? (
              <span className="flex items-center gap-1 truncate">
                <IconMapPin aria-hidden stroke={1.8} className="size-3 shrink-0" />
                {artist.location}
              </span>
            ) : null}
          </p>

          {stats.length > 0 ? (
            <dl className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {stats.map((stat, index) => (
                <div key={stat.label} className="flex items-baseline gap-1.5">
                  {index > 0 ? (
                    <span aria-hidden className="mr-2 text-muted-foreground/50">
                      ·
                    </span>
                  ) : null}
                  <dd className="font-display text-[17px] leading-none tabular-nums">
                    {stat.value}
                  </dd>
                  <dt className="eyebrow text-[8px]">{stat.label}</dt>
                </div>
              ))}
            </dl>
          ) : null}

          {bio ? (
            <div className="mt-3 max-w-prose">
              <p
                className={`text-[12.5px] leading-relaxed text-muted-foreground ${
                  longBio && !bioOpen ? "line-clamp-2" : ""
                }`}
              >
                {bio}
              </p>
              {longBio ? (
                <button
                  type="button"
                  onClick={() => setBioOpen((value) => !value)}
                  aria-expanded={bioOpen}
                  className="eyebrow mt-1 text-[8.5px] text-primary outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {bioOpen ? "Show less" : "Show more"}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={playShuffled}
              disabled={tracks.length === 0}
              className="eyebrow inline-flex items-center gap-1.5 rounded-[4px] border border-foreground/25 px-3 py-2 text-[9px] outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <IconArrowsShuffle aria-hidden stroke={1.9} className="size-3.5" />
              Shuffle
            </button>

            <button
              type="button"
              onClick={queueEverything}
              disabled={tracks.length === 0}
              className="eyebrow inline-flex items-center gap-1.5 rounded-[4px] border border-foreground/25 px-3 py-2 text-[9px] outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <IconPlaylistAdd aria-hidden stroke={1.9} className="size-3.5" />
              Add all to queue
            </button>

            <p aria-live="polite" className="eyebrow min-h-3 text-[8px] text-muted-foreground">
              {queued > 0
                ? `${queued} ${queued === 1 ? "track" : "tracks"} added behind what is playing.`
                : ""}
            </p>
          </div>
        </div>
      </header>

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

      {/* The sections of the file sit behind tabs, with a rule under the open one. */}
      <div
        role="tablist"
        aria-label="Artist sections"
        className="flex items-center gap-1 border-b border-foreground/25"
      >
        {tabs.map((entry) => {
          const active = tab === entry.id;

          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(entry.id)}
              className={`relative -mb-px flex min-h-11 items-center gap-2 px-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <entry.icon aria-hidden stroke={active ? 2 : 1.7} className="size-[17px]" />
              <span className="text-[13px] font-medium">{entry.label}</span>
              {entry.count > 0 ? (
                <span className="font-mono text-[9px] tabular-nums text-muted-foreground">
                  {entry.count}
                </span>
              ) : null}
              <span
                aria-hidden
                className={`absolute inset-x-0 bottom-0 h-[2px] bg-primary transition-opacity ${
                  active ? "opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {tab === "tracks" ? (
        status === "loading" ? (
          <ul className="flex flex-col" aria-busy>
            {[0, 1, 2, 3].map((row) => (
              <li key={row} className="flex items-center gap-3 border-b border-border/70 py-2.5">
                <span className="size-11 shrink-0 animate-pulse rounded-[3px] bg-secondary" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/2 animate-pulse rounded-[1px] bg-secondary" />
                  <span className="block h-2.5 w-1/3 animate-pulse rounded-[1px] bg-secondary/70" />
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
            className="border-b border-border/70 py-6 text-[12px] text-muted-foreground"
          >
            No tracks came back for this artist.
          </p>
        )
      ) : albums.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} className="w-full" />
          ))}
        </div>
      ) : (
        <p
          role="status"
          className="border-b border-border/70 py-6 text-[12px] text-muted-foreground"
        >
          No releases yet.
        </p>
      )}
    </div>
  );
}
