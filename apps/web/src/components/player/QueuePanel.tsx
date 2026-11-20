"use client";

import { formatDuration } from "@music/shared";
import { IconMusic, IconPlayerPlay } from "@tabler/icons-react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { jumpToQueueItem } from "@/lib/previewPlayer";

export function QueuePanel() {
  const { queue, index, playingId } = usePreviewPlayer();

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
        <IconMusic aria-hidden stroke={1.5} className="size-7 text-muted-foreground" />
        <p className="text-sm font-medium">The queue is empty</p>
        <p className="max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
          Play a track from Home, Search or your Library and the list it came from lands here.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {queue.map((track, position) => {
        const current = position === index;
        const playing = current && playingId === track.id;

        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a queue can hold the same track twice, so the position is its identity here
          <li key={`${track.id}-${position}`}>
            <button
              type="button"
              onClick={() => jumpToQueueItem(position)}
              aria-current={current ? "true" : undefined}
              className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
                current ? "bg-primary/10" : "hover:bg-secondary/70"
              }`}
            >
              <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-secondary">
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
                {current ? (
                  <span className="absolute inset-0 grid place-items-center bg-background/55">
                    <IconPlayerPlay aria-hidden stroke={2} className="size-3.5 text-primary" />
                  </span>
                ) : null}
              </span>

              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-[13px] leading-tight font-medium ${
                    current ? "text-primary" : ""
                  }`}
                >
                  {track.title}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                  {track.artist}
                </span>
              </span>

              {playing ? (
                <span aria-hidden className="flex h-3 items-end gap-0.5 pr-1">
                  <span
                    className="w-0.5 origin-bottom animate-[equalize_900ms_ease-in-out_infinite] rounded-full bg-primary"
                    style={{ height: "60%" }}
                  />
                  <span
                    className="w-0.5 origin-bottom animate-[equalize_700ms_ease-in-out_infinite_120ms] rounded-full bg-primary"
                    style={{ height: "100%" }}
                  />
                  <span
                    className="w-0.5 origin-bottom animate-[equalize_1100ms_ease-in-out_infinite_240ms] rounded-full bg-primary"
                    style={{ height: "75%" }}
                  />
                </span>
              ) : (
                <span className="shrink-0 pr-1 text-[11px] text-muted-foreground tabular-nums">
                  {formatDuration(track.durationSeconds)}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
