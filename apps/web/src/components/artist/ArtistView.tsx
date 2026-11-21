"use client";

import type { Album, Artist, Track } from "@music/providers";
import {
  IconArrowsShuffle,
  IconPlayerPlay,
  IconUserCheck,
  IconUserCircle,
  IconUserPlus,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { AlbumCard } from "@/components/home/AlbumCard";
import { TrackRow } from "@/components/search/TrackRow";
import { useFollows } from "@/hooks/useFollows";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { playQueue, toggleShuffle } from "@/lib/previewPlayer";

type ArtistPayload = {
  artist?: Artist;
  tracks?: Track[];
  albums?: Album[];
  error?: string;
};

type Status = "loading" | "ready" | "error";

export function ArtistView({ artistId }: { artistId: string }) {
  const { shuffle } = usePreviewPlayer();
  const { isFollowing, toggle } = useFollows();
  const following = isFollowing(artistId);
  const [payload, setPayload] = useState<ArtistPayload>({});
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);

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

  return (
    <div className="flex flex-col gap-6">
      <section className="relative isolate overflow-hidden rounded-2xl border border-border/50 bg-card/40 p-4">
        {artist?.artworkUrl ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {/* biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts */}
            <img
              src={artist.artworkUrl}
              alt=""
              className="size-full scale-150 object-cover opacity-25 blur-3xl"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-background/60 via-background/80 to-background/95" />
          </div>
        ) : null}

        <div className="flex items-center gap-4">
          <span className="grid size-[5rem] shrink-0 place-items-center overflow-hidden rounded-full border border-border/60 bg-secondary shadow-[0_18px_40px_-22px_rgba(0,0,0,0.8)]">
            {artist?.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img src={artist.artworkUrl} alt="" className="size-full object-cover" />
            ) : (
              <IconUserCircle aria-hidden stroke={1.5} className="size-8 text-muted-foreground" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
              Artist
            </p>
            <h1 className="mt-0.5 truncate text-2xl font-semibold tracking-tight">{name}</h1>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {status === "loading"
                ? "Loading the catalogue…"
                : `${tracks.length} ${tracks.length === 1 ? "track" : "tracks"} · ${albums.length} ${
                    albums.length === 1 ? "release" : "releases"
                  }`}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => playQueue(tracks)}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconPlayerPlay aria-hidden stroke={2} className="size-3.5" />
            Play
          </button>

          <button
            type="button"
            onClick={playShuffled}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3.5 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconArrowsShuffle aria-hidden stroke={1.9} className="size-3.5" />
            Shuffle
          </button>

          {artist ? (
            <button
              type="button"
              onClick={() => toggle(artist)}
              aria-pressed={following}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                following
                  ? "border-primary/40 bg-primary/15 text-primary hover:bg-primary/20"
                  : "border-border/60 hover:bg-secondary"
              }`}
            >
              {following ? (
                <IconUserCheck aria-hidden stroke={1.9} className="size-3.5" />
              ) : (
                <IconUserPlus aria-hidden stroke={1.9} className="size-3.5" />
              )}
              {following ? "Following" : "Follow"}
            </button>
          ) : null}
        </div>
      </section>

      {status === "error" ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-border/60 bg-card/50 px-3 py-4">
          <p className="text-sm font-medium">The catalogue is having a moment.</p>
          <p className="text-xs text-muted-foreground">{payload.error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Try again
          </button>
        </div>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-medium">Popular tracks</h2>

        {status === "loading" ? (
          <ul className="flex flex-col gap-2" aria-busy>
            {[0, 1, 2, 3].map((row) => (
              <li
                key={row}
                className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/30 p-2"
              >
                <span className="size-12 shrink-0 animate-pulse rounded-lg bg-secondary" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/2 animate-pulse rounded-full bg-secondary" />
                  <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-secondary/70" />
                </span>
              </li>
            ))}
          </ul>
        ) : tracks.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {tracks.map((track) => (
              <TrackRow key={track.id} track={track} queue={tracks} />
            ))}
          </ul>
        ) : (
          <p
            role="status"
            className="rounded-xl border border-dashed border-border/60 px-3 py-6 text-center text-xs text-muted-foreground"
          >
            No tracks came back for this artist.
          </p>
        )}
      </section>

      {albums.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-medium">Releases</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
