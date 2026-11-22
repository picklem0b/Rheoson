"use client";

import type { Track } from "@music/providers";
import { IconArrowLeft, IconDisc, IconPlayerPlay, IconPlaylist } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { formatPlaylistDuration } from "@/lib/library";
import { playQueue } from "@/lib/previewPlayer";

type CatalogueTracksProps = {
  id: string;
  kind: "album" | "playlist";
  /** The catalogue the collection belongs to; Audius when absent. */
  provider?: string;
};

/** A public catalogue collection: an album or someone else's playlist. */
export function CatalogueTracks({ id, kind, provider }: CatalogueTracksProps) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const { hidden } = useHiddenTracks();

  useEffect(() => {
    const controller = new AbortController();

    const query = provider ? `?provider=${encodeURIComponent(provider)}` : "";

    fetch(`/api/playlist/${id}${query}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { tracks?: Track[] } | null;

        if (!response.ok) {
          throw new Error("That collection could not be opened.");
        }

        setTracks(payload?.tracks ?? []);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      });

    return () => controller.abort();
  }, [id, provider]);

  const visible = tracks;
  const playable = tracks.filter((track) => !hidden.includes(track.id));
  const artwork = tracks.find((track) => track.artworkUrl)?.artworkUrl ?? null;
  const label = kind === "album" ? "Album" : "Public playlist";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/50 bg-secondary text-muted-foreground">
          {artwork ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={artwork} alt="" className="size-full object-cover" />
          ) : kind === "album" ? (
            <IconDisc aria-hidden stroke={1.5} className="size-8" />
          ) : (
            <IconPlaylist aria-hidden stroke={1.5} className="size-8" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {label}
          </p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight">
            {tracks[0] ? `${tracks[0].artist}` : kind === "album" ? "Album" : "Playlist"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {visible.length} {visible.length === 1 ? "track" : "tracks"}
            {tracks.length > 0
              ? ` · ${formatPlaylistDuration(tracks.reduce((sum, track) => sum + track.durationSeconds, 0))}`
              : ""}
          </p>
        </div>
      </div>

      {status === "loading" ? (
        <ul aria-hidden className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <li key={row} className="h-16 animate-pulse rounded-xl bg-secondary/40" />
          ))}
        </ul>
      ) : null}

      {status === "error" ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-4 py-10 text-center">
          <p className="text-sm font-medium">This collection did not open</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            The catalogue may have moved it. Try another result.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconArrowLeft aria-hidden stroke={1.9} className="size-3.5" />
            Back to search
          </Link>
        </div>
      ) : null}

      {status === "ready" ? (
        visible.length > 0 ? (
          <>
            <button
              type="button"
              onClick={() => playQueue(playable)}
              className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconPlayerPlay aria-hidden stroke={2} className="size-3.5" />
              Play all
            </button>

            <ul className="flex flex-col gap-2">
              {visible.map((track) => (
                <TrackRow key={track.id} track={track} queue={visible} />
              ))}
            </ul>
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-border/60 px-4 py-10 text-center text-xs text-muted-foreground">
            Nothing playable in this collection.
          </p>
        )
      ) : null}
    </div>
  );
}
