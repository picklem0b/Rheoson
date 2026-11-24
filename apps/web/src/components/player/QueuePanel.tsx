"use client";

import { formatDuration } from "@music/shared";
import {
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconGripVertical,
  IconMusic,
  IconPlayerPlay,
  IconX,
} from "@tabler/icons-react";
import { useRef, useState } from "react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { jumpToQueueItem, moveQueueItem, removeFromQueue } from "@/lib/previewPlayer";
import { playableSeconds } from "@/lib/trackPlayback";

import { TrackDetails } from "./TrackDetails";

const HOLD_MS = 420;

export function QueuePanel() {
  const { queue, index, playingId, track } = usePreviewPlayer();
  const [arranging, setArranging] = useState<number | null>(null);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);

  function cancelHold() {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function beginHold(position: number) {
    cancelHold();
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      held.current = true;
      setArranging(position);
    }, HOLD_MS);
  }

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
    <div className="flex flex-col gap-1 pb-2">
      {track ? <TrackDetails track={track} className="mb-1" /> : null}

      <p className="px-2 pb-1 text-[10px] font-medium tracking-wide text-muted-foreground/80">
        {arranging === null
          ? "Hold a track to move it in the queue."
          : "Move this track with the arrows, then tap done."}
      </p>

      <p aria-live="polite" className="sr-only">
        {arranging === null
          ? ""
          : `${queue[arranging]?.title ?? "Track"} is at position ${arranging + 1} of ${queue.length}`}
      </p>

      <ul className="flex flex-col gap-1">
        {queue.map((track, position) => {
          const current = position === index;
          const playing = current && playingId === track.id;
          const moving = arranging === position;

          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a queue can hold the same track twice, so the position is its identity here
              key={`${track.id}-${position}`}
              className={`flex items-center gap-1 rounded-xl transition-colors ${
                moving ? "bg-primary/10 ring-1 ring-primary/35" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (held.current) {
                    held.current = false;
                    return;
                  }

                  if (arranging !== null) {
                    return;
                  }

                  jumpToQueueItem(position);
                }}
                onPointerDown={() => beginHold(position)}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onContextMenu={(event) => event.preventDefault()}
                aria-current={current ? "true" : undefined}
                className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 ${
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

                {moving ? (
                  <IconGripVertical
                    aria-hidden
                    stroke={2}
                    className="size-4 shrink-0 text-primary"
                  />
                ) : playing ? (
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
                    {formatDuration(playableSeconds(track))}
                  </span>
                )}
              </button>

              {moving ? (
                <div className="flex shrink-0 items-center gap-0.5 pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      moveQueueItem(position, position - 1);
                      setArranging(position - 1);
                    }}
                    disabled={position === 0}
                    aria-label={`Move ${track.title} earlier`}
                    className="grid size-8 place-items-center rounded-full bg-secondary text-foreground outline-none transition-colors hover:bg-secondary/70 disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <IconArrowUp aria-hidden stroke={2.2} className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      moveQueueItem(position, position + 1);
                      setArranging(position + 1);
                    }}
                    disabled={position === queue.length - 1}
                    aria-label={`Move ${track.title} later`}
                    className="grid size-8 place-items-center rounded-full bg-secondary text-foreground outline-none transition-colors hover:bg-secondary/70 disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <IconArrowDown aria-hidden stroke={2.2} className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArranging(null)}
                    aria-label="Finish moving"
                    className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <IconCheck aria-hidden stroke={2.4} className="size-4" />
                  </button>
                </div>
              ) : current ? (
                <span aria-hidden className="size-7 shrink-0" />
              ) : (
                <button
                  type="button"
                  onClick={() => removeFromQueue(position)}
                  aria-label={`Remove ${track.title} from the queue`}
                  className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <IconX aria-hidden stroke={2} className="size-3.5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
