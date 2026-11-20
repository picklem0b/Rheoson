"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import { IconLoader2, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";

export function TrackRow({ track }: { track: Track }) {
  const { playingId, loadingId, toggle } = usePreviewPlayer();
  const playing = playingId === track.id;
  const loading = loadingId === track.id;

  return (
    <li className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/40 p-2 transition-colors hover:bg-card/70">
      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
        {track.artworkUrl ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts, so next/image has no stable pattern to allowlist
          <img src={track.artworkUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : null}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{track.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{track.artist}</span>
      </span>

      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatDuration(track.durationSeconds)}
      </span>

      <button
        type="button"
        onClick={() => void toggle(track)}
        aria-label={`${playing ? "Pause" : "Play"} ${track.title} by ${track.artist}`}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        {loading ? (
          <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
        ) : playing ? (
          <IconPlayerPause aria-hidden stroke={2} className="size-4" />
        ) : (
          <IconPlayerPlay aria-hidden stroke={1.8} className="size-4" />
        )}
      </button>
    </li>
  );
}
