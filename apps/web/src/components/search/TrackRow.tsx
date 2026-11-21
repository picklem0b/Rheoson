"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconLoader2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react";

import { TrackMenu } from "@/components/player/TrackMenu";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";

type TrackRowProps = {
  track: Track;
  /** The list this row belongs to: next/previous walk it after playback starts. */
  queue?: Track[];
  onRemove?: () => void;
  /** Two per row on Home: the same row, folded down to a card. */
  compact?: boolean;
  /** Lets the list animate a row in without wrapping it in a non-li element. */
  className?: string;
};

/**
 * The whole row is the play button. A track is identified by its row, not by a
 * small circle on the right; the row's only separate control is ••• .
 */
export function TrackRow({
  track,
  queue,
  onRemove,
  compact = false,
  className = "",
}: TrackRowProps) {
  const { playingId, loadingId, toggle } = usePreviewPlayer();
  const playing = playingId === track.id;
  const loading = loadingId === track.id;

  function activate() {
    void toggle(track, queue);
  }

  if (compact) {
    return (
      <li
        className={`group flex min-w-0 items-center gap-0.5 rounded-xl border border-border/50 bg-card/40 pr-1 transition-colors hover:bg-card/70 ${className}`}
      >
        <button
          type="button"
          onClick={activate}
          aria-label={`${playing ? "Pause" : "Play"} ${track.title} by ${track.artist}`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-xl p-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-secondary">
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
                <IconMusic aria-hidden className="size-3.5" />
              </span>
            )}

            {playing ? (
              <span className="absolute inset-0 grid place-items-center bg-background/55">
                <IconPlayerPause aria-hidden stroke={2} className="size-3 text-primary" />
              </span>
            ) : null}
          </span>

          <span className="min-w-0 flex-1">
            <span
              className={`block truncate text-[12px] leading-tight font-medium ${
                playing ? "text-primary" : ""
              }`}
            >
              {loading ? "Loading…" : track.title}
            </span>
            <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
              {track.artist}
            </span>
          </span>
        </button>

        <TrackMenu track={track} size="sm" />
      </li>
    );
  }

  return (
    <li
      className={`group flex items-center gap-0.5 rounded-xl border border-border/50 bg-card/40 pr-1 transition-colors hover:bg-card/70 ${className}`}
    >
      <button
        type="button"
        onClick={activate}
        aria-label={`${playing ? "Pause" : "Play"} ${track.title} by ${track.artist}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-secondary">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts, so next/image has no stable pattern to allowlist
            <img src={track.artworkUrl} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconMusic aria-hidden className="size-4" />
            </span>
          )}

          <span className="absolute inset-0 grid place-items-center bg-background/45 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            {loading ? (
              <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
            ) : playing ? (
              <IconPlayerPause aria-hidden stroke={2} className="size-4" />
            ) : (
              <IconPlayerPlay aria-hidden stroke={1.8} className="size-4" />
            )}
          </span>

          {playing ? (
            <span className="absolute inset-0 grid place-items-center bg-background/55">
              <span aria-hidden className="flex h-3.5 items-end gap-0.5">
                <span
                  className="w-0.5 animate-[equalize_900ms_ease-in-out_infinite] rounded-full bg-primary"
                  style={{ height: "60%" }}
                />
                <span
                  className="w-0.5 animate-[equalize_700ms_ease-in-out_infinite_120ms] rounded-full bg-primary"
                  style={{ height: "100%" }}
                />
                <span
                  className="w-0.5 animate-[equalize_1100ms_ease-in-out_infinite_240ms] rounded-full bg-primary"
                  style={{ height: "75%" }}
                />
              </span>
            </span>
          ) : null}
        </span>

        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm font-medium ${playing ? "text-primary" : ""}`}>
            {track.title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{track.artist}</span>
        </span>
      </button>

      <span className="hidden shrink-0 text-[11px] text-muted-foreground tabular-nums min-[380px]:inline">
        {formatDuration(track.durationSeconds)}
      </span>

      <TrackMenu track={track} />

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
