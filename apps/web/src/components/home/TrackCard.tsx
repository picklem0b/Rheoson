"use client";

import type { Track } from "@music/providers";
import { IconLoader2, IconMusic, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";

export function TrackCard({ track, queue }: { track: Track; queue?: Track[] }) {
  const { playingId, loadingId, toggle } = usePreviewPlayer();
  const playing = playingId === track.id;
  const loading = loadingId === track.id;

  return (
    <div className="group w-[9.5rem] shrink-0">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border/50 bg-secondary">
        {track.artworkUrl ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
          <img
            src={track.artworkUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <IconMusic aria-hidden className="size-8" />
          </span>
        )}

        <button
          type="button"
          onClick={() => void toggle(track, queue)}
          aria-label={`${playing ? "Pause" : "Play"} ${track.title} by ${track.artist}`}
          className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_-6px_rgba(0,0,0,0.6)] outline-none transition-transform duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {loading ? (
            <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
          ) : playing ? (
            <IconPlayerPause aria-hidden stroke={2} className="size-4" />
          ) : (
            <IconPlayerPlay aria-hidden stroke={2} className="size-4" />
          )}
        </button>
      </div>

      <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-medium">{track.title}</p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{track.artist}</p>
    </div>
  );
}
