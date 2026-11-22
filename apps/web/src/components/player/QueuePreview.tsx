"use client";

import { formatDuration } from "@music/shared";
import { IconMusic, IconPlayerPlay } from "@tabler/icons-react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { jumpToQueueItem } from "@/lib/previewPlayer";
import { playableSeconds } from "@/lib/trackPlayback";
import { displayArtist, displayTitle } from "@/lib/trackTitle";

export function QueuePreview() {
  const { queue, index } = usePreviewPlayer();
  const upcoming = queue
    .slice(index + 1, index + 4)
    .map((track, offset) => ({ track, position: index + 1 + offset }));

  if (queue.length === 0) {
    return (
      <p className="px-2.5 py-4 text-[13px] text-muted-foreground">
        Nothing queued. Play a list and it appears here.
      </p>
    );
  }

  if (upcoming.length === 0) {
    return (
      <p className="px-2.5 py-4 text-[13px] text-muted-foreground">
        This is the last track. Add something with the menu.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-0.5">
      {upcoming.map(({ track, position }) => (
        <li key={`${track.id}-${position}`}>
          <button
            type="button"
            onClick={() => jumpToQueueItem(position)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span className="size-9 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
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
                  <IconMusic aria-hidden className="size-4" />
                </span>
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{displayTitle(track)}</span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {displayArtist(track)}
              </span>
            </span>

            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {formatDuration(playableSeconds(track))}
            </span>

            <IconPlayerPlay
              aria-hidden
              stroke={1.9}
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
