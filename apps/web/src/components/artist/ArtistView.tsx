"use client";

import type { Album, Artist, PublicPlaylist, Track } from "@music/providers";
import {
  IconArrowsShuffle,
  IconCheck,
  IconMapPin,
  IconMusic,
  IconPlaylist,
  IconPlaylistAdd,
  IconUserCheck,
  IconUserCircle,
  IconUserPlus,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AlbumCard } from "@/components/home/AlbumCard";
import { TrackRow } from "@/components/search/TrackRow";
import { useFollows } from "@/hooks/useFollows";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { enqueueTracks, playQueue, toggleShuffle } from "@/lib/previewPlayer";
import { providerLabels } from "@/lib/providers";

import { VerifiedBadge } from "./VerifiedBadge";

type ArtistPayload = {
  artist?: Artist;
  tracks?: Track[];
  albums?: Album[];
  playlists?: PublicPlaylist[];
  error?: string;
};

type Status = "loading" | "ready" | "error";
type Tab = "tracks" | "releases" | "playlists";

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

function PlaylistCard({ playlist }: { playlist: PublicPlaylist }) {
  return (
    <Link
      href={`/playlist/${playlist.id}?provider=${playlist.provider}`}
      className="group flex w-36 shrink-0 flex-col gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span className="relative grid aspect-square place-items-center overflow-hidden rounded-[3px] border border-foreground/20 bg-secondary shadow-[var(--shadow-sheet)] transition-transform duration-500 group-hover:-translate-y-1">
        {playlist.artworkUrl ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
          <img
            src={playlist.artworkUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <IconPlaylist aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
        )}
        <span className="absolute bottom-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-background/85 text-foreground backdrop-blur">
          <IconPlaylist aria-hidden stroke={1.9} className="size-3" />
        </span>
      </span>

      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] leading-snug font-medium">{playlist.title}</span>
        <span className="eyebrow mt-1 block truncate text-[8px] tracking-[0.14em] text-muted-foreground">
          Playlist · {playlist.trackCount} {playlist.trackCount === 1 ? "track" : "tracks"}
        </span>
      </span>
    </Link>
  );
}

export function ArtistView({ artistId, provider }: { artistId: string; provider?: string }) {
  const { shuffle } = usePreviewPlayer();
  const { isFollowing, toggle } = useFollows();
  const following = isFollowing(artistId);
  const [payload, setPayload] = useState<ArtistPayload>({});
  const [status, setStatus] = useState<Status>("loading");
  /* A catalogue that has no artist pages answers 404; that is a fact about the
     provider, not a failure to retry. */
  const [missingProfile, setMissingProfile] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [queued, setQueued] = useState(0);
  const [tab, setTab] = useState<Tab>("tracks");

  useEffect(() => {
    const controller = new AbortController();

    setStatus("loading");
    setMissingProfile(false);

    const query = new URLSearchParams();

    if (provider) {
      query.set("provider", provider);
    }

    if (attempt > 0) {
      query.set("retry", String(attempt));
    }

    const suffix = query.size > 0 ? `?${query.toString()}` : "";

    fetch(`/api/artist/${encodeURIComponent(artistId)}${suffix}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as ArtistPayload | null;

        if (!response.ok) {
          if (response.status === 404) {
            setMissingProfile(true);
          }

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
  }, [artistId, attempt, provider]);

  /* A catalogue without artist pages gets the plain truth instead of an empty
     shell and a shuffle button that leads nowhere. */
  if (missingProfile) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-2xl border border-border/60 pane px-4 py-5">
        <p className="font-display text-[22px] leading-tight">No artist profile here</p>
        <p className="max-w-prose text-[12.5px] leading-relaxed text-muted-foreground">
          {provider
            ? (providerLabels[provider as keyof typeof providerLabels] ?? "This catalogue")
            : "This catalogue"}{" "}
          does not publish artist profiles in this catalogue. The tracks are still playable from
          search and the player.
        </p>
        <Link
          href="/search"
          className="mt-1 inline-flex items-center rounded-full border border-border px-3 py-1.5 text-[12px] font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Back to search
        </Link>
      </div>
    );
  }

  const artist = payload.artist;
  const tracks = payload.tracks ?? [];
  const albums = payload.albums ?? [];
  const playlists = payload.playlists ?? [];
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

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "tracks", label: "Tracks", count: tracks.length },
    { id: "releases", label: "Releases", count: albums.length },
    { id: "playlists", label: "Playlists", count: playlists.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="pane relative isolate overflow-hidden rounded-[20px] border border-foreground/15 px-4 pt-4 pb-4">
        {artist?.coverArtworkUrl ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {/* biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts */}
            <img
              src={artist.coverArtworkUrl}
              alt=""
              className="size-full scale-110 object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/75 to-background" />
          </div>
        ) : null}

        <div className="flex items-start gap-4">
          <span className="relative grid size-[5.25rem] shrink-0 place-items-center overflow-hidden rounded-full border border-foreground/25 bg-secondary shadow-[var(--shadow-lift)] ring-1 ring-background/60">
            {artist?.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img src={artist.artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconUserCircle aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
            )}
          </span>

          <div className="min-w-0 flex-1 pt-1">
            <p className="eyebrow text-[8px] text-muted-foreground">Artist</p>
            <h1 className="mt-1 flex items-center gap-2 font-display text-[32px] leading-[1] tracking-[-0.025em]">
              <span className="truncate">{name}</span>
              {artist?.verified ? <VerifiedBadge className="size-[20px]" /> : null}
            </h1>

            <p className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
              {artist?.handle ? <span className="truncate">@{artist.handle}</span> : null}
              {artist?.location ? (
                <span className="flex min-w-0 items-center gap-1 truncate">
                  <IconMapPin aria-hidden stroke={1.8} className="size-3 shrink-0" />
                  <span className="truncate">{artist.location}</span>
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {stats.length > 0 ? (
          <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            {stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-1.5">
                <dd className="font-display text-[17px] leading-none tabular-nums">{stat.value}</dd>
                <dt className="eyebrow text-[8px] text-muted-foreground">{stat.label}</dt>
              </div>
            ))}
          </dl>
        ) : null}

        {artist?.bio ? (
          <p className="mt-3 line-clamp-3 max-w-prose text-[12px] leading-relaxed text-muted-foreground">
            {artist.bio}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={playShuffled}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconArrowsShuffle aria-hidden stroke={2} className="size-3.5" />
            Shuffle
          </button>

          {artist ? (
            <button
              type="button"
              onClick={() => toggle(artist)}
              aria-pressed={following}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-medium outline-none transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 ${
                following
                  ? "border-foreground/20 bg-secondary text-foreground"
                  : "border-foreground/25 text-foreground hover:bg-secondary"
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
            onClick={queueEverything}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/25 px-3.5 py-2 text-[12px] font-medium outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <IconPlaylistAdd aria-hidden stroke={1.9} className="size-3.5" />
            Add all
          </button>
        </div>

        <p aria-live="polite" className="mt-2 min-h-3 text-[10px] text-muted-foreground">
          {queued > 0
            ? `${queued} ${queued === 1 ? "track" : "tracks"} added behind what is playing.`
            : ""}
        </p>
      </section>

      {status === "error" ? (
        <div className="flex flex-col items-start gap-1.5 border-l-2 border-destructive pl-3">
          <p className="font-display text-[19px] leading-tight">Couldn't load this artist</p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">{payload.error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="eyebrow mt-1 border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label={`${name} catalogue`}
        className="glass flex items-center gap-1 rounded-full p-1"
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
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                active
                  ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-10px_var(--primary)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="truncate">{entry.label}</span>
              <span
                className={`shrink-0 text-[10px] tabular-nums ${
                  active ? "text-primary-foreground/75" : "text-muted-foreground/70"
                }`}
              >
                {entry.count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "tracks" ? (
        <section className="flex flex-col" aria-label="Tracks">
          {status === "loading" ? (
            <ul className="flex flex-col" aria-busy>
              {[0, 1, 2, 3].map((row) => (
                <li key={row} className="flex items-center gap-3 border-b border-border/70 py-2.5">
                  <span className="size-10 shrink-0 animate-pulse rounded-[3px] bg-secondary" />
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
            <p className="border-b border-border/70 py-4 text-[12px] text-muted-foreground">
              No tracks came back for this artist.
            </p>
          )}
        </section>
      ) : null}

      {tab === "releases" ? (
        <section aria-label="Releases" className="flex flex-col gap-3">
          {albums.length > 0 ? (
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
              {albums.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          ) : (
            <p className="rounded-[16px] border border-dashed border-foreground/25 px-4 py-8 text-center text-[12px] text-muted-foreground">
              <IconMusic aria-hidden stroke={1.5} className="mx-auto mb-2 size-5" />
              This artist has no releases in the catalogue — only the tracks above.
            </p>
          )}
        </section>
      ) : null}

      {tab === "playlists" ? (
        <section aria-label="Playlists" className="flex flex-col gap-3">
          {playlists.length > 0 ? (
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
              {playlists.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} />
              ))}
            </div>
          ) : (
            <p className="rounded-[16px] border border-dashed border-foreground/25 px-4 py-8 text-center text-[12px] text-muted-foreground">
              <IconPlaylist aria-hidden stroke={1.5} className="mx-auto mb-2 size-5" />
              No public playlists from this artist yet.
            </p>
          )}
        </section>
      ) : null}

      <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <IconCheck aria-hidden stroke={2} className="size-3 text-primary" />
        Tracks, releases and playlists all come straight from the open catalogue.
      </p>
    </div>
  );
}
