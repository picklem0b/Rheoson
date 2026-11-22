"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconBookmark,
  IconBookmarkFilled,
  IconLoader2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { SectionHeading } from "@/components/home/SectionHeading";
import { PlayerSheet } from "@/components/player/PlayerSheet";
import { PlaylistPicker } from "@/components/player/PlaylistPicker";
import { useLibrary, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { playQueue, togglePlayback } from "@/lib/previewPlayer";
import { readRecentTracks } from "@/lib/recentTracks";
import { trackKind } from "@/lib/trackKind";

type Reel = { track: Track; label: string };
type Payload = { reels?: Reel[]; error?: string };
type Status = "loading" | "ready" | "error";
type Shelf = { label: string; tracks: Track[] };

/* Moods are searches, so a tap opens the catalogue on that shelf rather than
   pretending an editorial playlist exists. */
const moods = ["beats", "ambient", "lo-fi", "house", "hip-hop", "jazz", "electronic", "soul"];

function shelvesFrom(reels: Reel[]): Shelf[] {
  const shelves: Shelf[] = [];
  const seen = new Map<string, Set<string>>();

  for (const reel of reels) {
    let shelf = shelves.find((entry) => entry.label === reel.label);

    if (!shelf) {
      shelf = { label: reel.label, tracks: [] };
      shelves.push(shelf);
      seen.set(reel.label, new Set());
    }

    const ids = seen.get(reel.label);

    if (ids?.has(reel.track.id)) {
      continue;
    }

    ids?.add(reel.track.id);
    shelf.tracks.push(reel.track);
  }

  return shelves;
}

function PickCard({
  track,
  shelf,
  onAdd,
}: {
  track: Track;
  shelf: Shelf;
  onAdd: (track: Track) => void;
}) {
  const { playingId, loadingId } = usePreviewPlayer();
  const { isSaved, toggleSaved } = useLibrary();
  const playing = playingId === track.id;
  const loading = loadingId === track.id;
  const saved = isSaved(track.id);
  const format = trackKind(track);
  const index = shelf.tracks.findIndex((item) => item.id === track.id);

  function primary() {
    if (playing) {
      void togglePlayback();
      return;
    }

    playQueue(shelf.tracks, Math.max(0, index));
  }

  return (
    <article className="group w-[9.75rem] shrink-0">
      <div className="relative">
        <button
          type="button"
          onClick={primary}
          aria-label={playing ? `Pause ${track.title}` : `Play ${track.title} by ${track.artist}`}
          className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="relative block aspect-square overflow-hidden rounded-[16px] border border-foreground/15 bg-secondary shadow-[var(--shadow-sheet)] transition-transform duration-300 group-hover:-translate-y-0.5">
            {track.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img
                src={track.artworkUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              <span className="grid size-full place-items-center text-muted-foreground">
                <IconMusic aria-hidden className="size-7" />
              </span>
            )}

            <span
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
            />

            <span className="absolute bottom-2 left-2 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_22px_-10px_rgba(0,0,0,0.7)]">
              {loading ? (
                <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
              ) : playing ? (
                <IconPlayerPause aria-hidden stroke={2} className="size-4" />
              ) : (
                <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-4" />
              )}
            </span>
          </span>

          <span
            className={`mt-2 block truncate text-[12.5px] leading-tight font-medium ${
              playing ? "text-primary" : ""
            }`}
          >
            {track.title}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {track.artist}
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleSaved(track)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${track.title} from saved songs` : `Save ${track.title}`}
          className={`absolute top-2 right-2 grid size-8 place-items-center rounded-full border backdrop-blur-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
            saved
              ? "border-primary/40 bg-primary text-primary-foreground"
              : "border-white/20 bg-black/30 text-white/85 hover:bg-black/50 hover:text-white"
          }`}
        >
          {saved ? (
            <IconBookmarkFilled aria-hidden stroke={1.6} className="size-3.5" />
          ) : (
            <IconBookmark aria-hidden stroke={1.8} className="size-3.5" />
          )}
        </button>
      </div>

      <div className="mt-1.5 flex items-center gap-1.5">
        <span
          title={format.reason}
          className="rounded-full bg-foreground/[0.07] px-1.5 py-0.5 text-[8.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
        >
          {format.label}
        </span>
        <span className="font-mono text-[9px] text-muted-foreground tabular-nums">
          {formatDuration(track.durationSeconds)}
        </span>
        <button
          type="button"
          onClick={() => onAdd(track)}
          aria-label={`Add ${track.title} to a playlist`}
          title="Add to playlist"
          className="ml-auto grid size-7 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <IconPlus aria-hidden stroke={2} className="size-3.5" />
        </button>
      </div>
    </article>
  );
}

export function DiscoverView() {
  const [status, setStatus] = useState<Status>("loading");
  const [reels, setReels] = useState<Reel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [playlistTrack, setPlaylistTrack] = useState<Track | null>(null);
  const [seed] = useState(() => readRecentTracks());

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    const artists = [...new Set(seed.map((track) => track.artist))].slice(0, 2);

    for (const artist of artists) {
      query.append("artist", artist);
    }

    if (attempt > 0) {
      query.set("retry", String(attempt));
    }

    setStatus("loading");
    setError(null);

    fetch(`/api/discover?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as Payload | null;

        if (!response.ok) {
          throw new Error(body?.error ?? "The catalogue did not answer.");
        }

        setReels(body?.reels ?? []);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : "The catalogue did not answer.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [attempt, seed]);

  const shelves = shelvesFrom(reels);
  const total = new Set(reels.map((reel) => reel.track.id)).size;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Discover</h1>

      <header className="glass flex items-center gap-3 rounded-[20px] px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-[8px] text-primary">
            {total > 0 ? `${total} picks from the catalogue` : "The open catalogue"}
          </p>
          <p className="mt-1.5 font-display text-[24px] leading-[1.05] tracking-[-0.02em]">
            Something you have not heard yet
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAttempt((value) => value + 1)}
          aria-label="Load a fresh set of picks"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/15 bg-background/40 px-3 py-2 text-[11px] font-medium text-foreground outline-none transition-colors hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconRefresh
            aria-hidden
            stroke={1.8}
            className={`size-3.5 ${status === "loading" ? "animate-spin" : ""}`}
          />
          Shuffle picks
        </button>
      </header>

      <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {moods.map((mood) => (
          <Link
            key={mood}
            href={`/search?q=${encodeURIComponent(mood)}`}
            className="shrink-0 rounded-full border border-foreground/15 bg-card/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground outline-none transition-colors hover:border-foreground/35 hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {mood}
          </Link>
        ))}
      </div>

      {status === "loading" && reels.length === 0 ? (
        <div className="flex flex-col gap-3" aria-busy>
          <div className="h-5 w-40 animate-pulse rounded bg-secondary/70" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <div
                key={card}
                className="aspect-square animate-pulse rounded-[16px] bg-secondary/40"
              />
            ))}
          </div>
        </div>
      ) : null}

      {status === "error" ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-[18px] border border-destructive/30 bg-destructive/[0.06] px-4 py-6"
        >
          <p className="font-display text-[19px] leading-tight">Discover needs the catalogue</p>
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-1 rounded-full border border-foreground/25 px-3 py-1.5 text-[11px] font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Try again
          </button>
        </div>
      ) : null}

      {status === "ready" && reels.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[18px] border border-dashed border-foreground/25 px-5 py-12 text-center">
          <IconMusic aria-hidden stroke={1.5} className="size-7 text-muted-foreground" />
          <p className="font-display text-[21px] leading-tight">Nothing to surface right now</p>
          <p className="max-w-xs text-[11.5px] leading-relaxed text-muted-foreground">
            The catalogue had nothing to give. Shuffle the picks in a moment.
          </p>
        </div>
      ) : null}

      {shelves.map((shelf) => (
        <section key={shelf.label} className="flex flex-col gap-3">
          <SectionHeading title={shelf.label} meta={`${shelf.tracks.length} tracks`} />

          <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {shelf.tracks.map((track) => (
              <PickCard
                key={`${shelf.label}-${track.id}`}
                track={track}
                shelf={shelf}
                onAdd={setPlaylistTrack}
              />
            ))}
          </div>
        </section>
      ))}

      <PlayerSheet
        open={playlistTrack !== null}
        onClose={() => setPlaylistTrack(null)}
        title="Add to playlist"
        subtitle={playlistTrack?.title}
      >
        {playlistTrack ? (
          <PlaylistPicker track={playlistTrack} onAdded={() => setPlaylistTrack(null)} />
        ) : null}
      </PlayerSheet>
    </div>
  );
}
