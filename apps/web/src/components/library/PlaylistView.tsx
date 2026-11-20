"use client";

import { IconArrowLeft, IconPlaylist, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { useLibrary } from "@/hooks/usePreviewPlayer";
import { deletePlaylist, removeTrackFromPlaylist } from "@/lib/library";
import { playQueue } from "@/lib/previewPlayer";

export function PlaylistView({ playlistId }: { playlistId: string }) {
  const router = useRouter();
  const { playlists } = useLibrary();
  const [confirming, setConfirming] = useState(false);
  const [mounted, setMounted] = useState(false);
  const playlist = playlists.find((item) => item.id === playlistId);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* Playlists live in localStorage, so the server render cannot know them yet. */
  if (!mounted) {
    return <div aria-hidden className="h-44 animate-pulse rounded-2xl bg-secondary/50" />;
  }

  if (!playlist) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
          <IconPlaylist aria-hidden stroke={1.5} className="size-5" />
        </span>
        <p className="text-sm font-medium">This playlist is not on this device</p>
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
          Playlists are stored in this browser. A link opened somewhere else will not find them.
        </p>
        <Link
          href="/library"
          className="mt-1 inline-flex items-center gap-1 rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconArrowLeft aria-hidden stroke={1.9} className="size-3.5" />
          Back to Library
        </Link>
      </div>
    );
  }

  const artwork = playlist.tracks.find((track) => track.artworkUrl)?.artworkUrl ?? null;
  const minutes = Math.round(
    playlist.tracks.reduce((sum, track) => sum + track.durationSeconds, 0) / 60,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-primary/30 to-secondary text-primary shadow-[0_16px_34px_-20px_rgba(0,0,0,0.7)]">
          {artwork ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={artwork} alt="" className="size-full object-cover" />
          ) : (
            <IconPlaylist aria-hidden stroke={1.5} className="size-8" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Playlist
          </p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight">{playlist.name}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {playlist.tracks.length} {playlist.tracks.length === 1 ? "track" : "tracks"} · {minutes}{" "}
            min
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => playQueue(playlist.tracks)}
          disabled={playlist.tracks.length === 0}
          className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Play all
        </button>

        <button
          type="button"
          onClick={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }

            deletePlaylist(playlist.id);
            router.push("/library");
          }}
          className={`ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
            confirming
              ? "bg-destructive/15 text-destructive"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
          {confirming ? "Confirm delete" : "Delete"}
        </button>
      </div>

      {playlist.tracks.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {playlist.tracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              queue={playlist.tracks}
              onRemove={() => removeTrackFromPlaylist(playlist.id, track.id)}
            />
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/60 px-5 py-10 text-center">
          <p className="text-sm font-medium">Nothing here yet</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Play a track, open the player, then use Add to put it in this playlist.
          </p>
        </div>
      )}
    </div>
  );
}
