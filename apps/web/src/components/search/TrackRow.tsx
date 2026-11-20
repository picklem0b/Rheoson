"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import { IconLoader2, IconPlayerPause, IconPlayerPlay, IconTrash } from "@tabler/icons-react";

import { LikeButton } from "@/components/player/LikeButton";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";

type TrackRowProps = {
  track: Track;
  /** The list this row belongs to: next/previous walk it after playback starts. */
  queue?: Track[];
  onRemove?: () => void;
};

export function TrackRow({ track, queue, onRemove }: TrackRowProps) {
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

      <LikeButton track={track} size="sm" />

      <span className="hidden shrink-0 text-[11px] text-muted-foreground tabular-nums min-[380px]:inline">
        {formatDuration(track.durationSeconds)}
      </span>

      <button
        type="button"
        onClick={() => void toggle(track, queue)}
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

      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${track.title} from this playlist`}
          className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
        </button>
      ) : null}
    </li>
  );
}
