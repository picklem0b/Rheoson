"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconEyeOff,
  IconLoader2,
  IconMusic,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react";

import { TrackMenu } from "@/components/player/TrackMenu";
import { Badge } from "@/components/ui/Badge";
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { providerLabel } from "@/lib/providers";
import { trackKind } from "@/lib/trackKind";
import { playableSeconds } from "@/lib/trackPlayback";
import { displayArtist, displayTitle } from "@/lib/trackTitle";

type TrackRowProps = {
  track: Track;
  /** The list this row belongs to: next/previous walk it after playback starts. */
  queue?: Track[];
  onRemove?: () => void;
  /** Two per row on Home: the same row, folded down to a compact entry. */
  compact?: boolean;
  /** Lets the list animate a row in without wrapping it in a non-li element. */
  className?: string;
};

function HiddenBadge() {
  return (
    <span className="ml-1 inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border px-1.5 py-0.5 align-middle text-[9px] font-semibold text-muted-foreground">
      <IconEyeOff aria-hidden stroke={2} className="size-2.5" />
      Hidden
    </span>
  );
}

/**
 * The whole row is the play button. A track is identified by its row, not by a
 * small circle on the right; the row's only separate control is ••• .
 *
 * A hidden track stays on screen, greyed out and unplayable, until it is turned
 * back on from the menu — that state is the point of hiding it, so the track
 * should not silently vanish from the list you were reading.
 */
export function TrackRow({
  track,
  queue,
  onRemove,
  compact = false,
  className = "",
}: TrackRowProps) {
  const { playingId, loadingId, toggle } = usePreviewPlayer();
  const { hidden, unhide } = useHiddenTracks();
  const isHidden = hidden.includes(track.id);
  const format = trackKind(track);
  /* The release name, not the upload name. */
  const title = displayTitle(track);
  const artist = displayArtist(track);
  const playing = !isHidden && playingId === track.id;
  const loading = !isHidden && loadingId === track.id;
  const playableQueue = queue?.filter((item) => !hidden.includes(item.id));

  function activate() {
    if (isHidden) {
      return;
    }

    void toggle(track, playableQueue);
  }

  const disabled = isHidden
    ? "cursor-not-allowed opacity-45 saturate-50"
    : "transition-[background-color,box-shadow] duration-300 hover:bg-foreground/[0.035] hover:shadow-[inset_2px_0_0_0_var(--primary)]";

  if (compact) {
    return (
      <li
        className={`group flex min-w-0 items-center gap-0.5 border-b border-border/70 pr-1 ${disabled} ${className}`}
        aria-disabled={isHidden}
      >
        <button
          type="button"
          onClick={activate}
          disabled={isHidden}
          title={isHidden ? "Hidden — turn it back on from •••" : undefined}
          aria-label={
            isHidden
              ? `${title} is hidden and cannot play`
              : `${playing ? "Pause" : "Play"} ${title} by ${artist}`
          }
          className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-1 pl-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed"
        >
          <span className="relative size-9 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
            {track.artworkUrl ? (
              // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
              <img
                src={track.artworkUrl}
                alt=""
                loading="lazy"
                onError={(event) => {
                  /* A dead CDN host leaves the placeholder, never a broken icon. */
                  event.currentTarget.style.display = "none";
                }}
                className="size-full object-cover"
              />
            ) : (
              <span className="grid size-full place-items-center text-muted-foreground">
                <IconMusic aria-hidden className="size-3.5" />
              </span>
            )}

            {playing ? (
              <span className="absolute inset-0 grid place-items-center bg-background/60">
                <IconPlayerPause aria-hidden stroke={2} className="size-3 text-primary" />
              </span>
            ) : null}
          </span>

          <span className="min-w-0 flex-1">
            <span
              className={`flex items-center gap-0.5 text-[12.5px] leading-tight font-medium ${
                playing ? "text-primary" : ""
              }`}
            >
              <span className="truncate">{loading ? "Loading…" : title}</span>
              {isHidden ? <HiddenBadge /> : null}
            </span>
            <span className="mt-1 block truncate text-[11px] text-muted-foreground">
              {artist} · {format.label}
            </span>
          </span>
        </button>

        <TrackMenu track={track} size="sm" />
      </li>
    );
  }

  return (
    <li
      className={`group relative flex items-center gap-0.5 border-b border-border/70 pr-1 ${disabled} ${className}`}
      aria-disabled={isHidden}
    >
      <button
        type="button"
        onClick={activate}
        disabled={isHidden}
        title={isHidden ? "Hidden — turn it back on from •••" : undefined}
        aria-label={
          isHidden
            ? `${title} is hidden and cannot play`
            : `${playing ? "Pause" : "Play"} ${title} by ${artist}`
        }
        className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-1 pl-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed"
      >
        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary shadow-sm transition-transform duration-300 group-hover:-translate-y-px">
          {track.artworkUrl ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts, so next/image has no stable pattern to allowlist
            <img
              src={track.artworkUrl}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
              className="size-full object-cover"
            />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground">
              <IconMusic aria-hidden className="size-4" />
            </span>
          )}

          {isHidden ? null : (
            <>
              <span className="absolute inset-0 grid place-items-center bg-background/55 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                {loading ? (
                  <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
                ) : playing ? (
                  <IconPlayerPause aria-hidden stroke={2} className="size-4" />
                ) : (
                  <IconPlayerPlay aria-hidden stroke={1.8} className="size-4" />
                )}
              </span>

              {playing ? (
                <span className="absolute inset-0 grid place-items-center bg-background/60">
                  <span aria-hidden className="flex h-3.5 items-end gap-0.5">
                    <span
                      className="w-0.5 animate-[equalize_900ms_ease-in-out_infinite] bg-primary"
                      style={{ height: "60%" }}
                    />
                    <span
                      className="w-0.5 animate-[equalize_700ms_ease-in-out_infinite_120ms] bg-primary"
                      style={{ height: "100%" }}
                    />
                    <span
                      className="w-0.5 animate-[equalize_1100ms_ease-in-out_infinite_240ms] bg-primary"
                      style={{ height: "75%" }}
                    />
                  </span>
                </span>
              ) : null}
            </>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={`flex items-center gap-0.5 text-[14px] leading-snug font-medium tracking-[-0.008em] ${
              playing ? "text-primary" : ""
            }`}
          >
            <span className="truncate">{title}</span>
            {isHidden ? <HiddenBadge /> : null}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="truncate">{artist}</span>
            <Badge
              variant="secondary"
              title={format.reason}
              className="h-auto shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.07em] uppercase"
            >
              {format.label}
            </Badge>
            {track.previewSeconds ? (
              <Badge
                variant="outline"
                title={`${providerLabel(track.provider)} offers a short preview`}
                className="h-auto shrink-0 rounded-full border-primary/25 px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.07em] text-primary uppercase"
              >
                {providerLabel(track.provider)} · {track.previewSeconds}s
              </Badge>
            ) : null}
          </span>
        </span>
      </button>

      <span
        title={
          track.previewSeconds
            ? `${track.previewSeconds}-second preview of ${formatDuration(track.durationSeconds)}`
            : undefined
        }
        className="hidden shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums min-[380px]:inline"
      >
        {formatDuration(playableSeconds(track))}
      </span>

      <TrackMenu track={track} />

      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${title} from this playlist`}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
        </button>
      ) : null}

      {isHidden ? (
        <button
          type="button"
          onClick={() => unhide(track.id)}
          className="eyebrow shrink-0 rounded-md px-2 py-1 text-[8px] font-semibold text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Enable
        </button>
      ) : null}
    </li>
  );
}
