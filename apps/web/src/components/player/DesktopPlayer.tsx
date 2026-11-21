"use client";

import { formatDuration } from "@music/shared";
import {
  IconArrowsShuffle,
  IconChevronUp,
  IconDots,
  IconLoader2,
  IconMicrophone2,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconPlaylist,
  IconRepeat,
  IconRepeatOnce,
  IconVolume,
} from "@tabler/icons-react";
import Link from "next/link";

import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { togglePlayerPanel } from "@/lib/playerPanels";
import {
  cycleRepeat,
  nextTrack,
  previousTrack,
  seekTo,
  setVolume,
  togglePlayback,
  toggleShuffle,
} from "@/lib/previewPlayer";

import { ProgressSlider } from "./ProgressSlider";
import { SaveButton } from "./SaveButton";
import { TrackArtwork } from "./TrackArtwork";

const control =
  "grid size-9 shrink-0 place-items-center rounded-[2px] text-muted-foreground outline-none transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90";

/**
 * The desktop transport, fixed to the floor of the page beside the rail.
 * It is the same player as the phone dock, laid out as a wide strip: what is
 * playing on the left, the transport in the middle, the room controls on the
 * right, with the seek rule drawn along the very top edge of the bar.
 */
export function DesktopPlayer() {
  const { track, playingId, loadingId, queue, shuffle, repeat, volume } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);

  if (!track) {
    return null;
  }

  const playing = playingId === track.id;
  const loading = loadingId === track.id;
  const total = duration > 0 ? duration : track.durationSeconds;
  const percent = total > 0 ? Math.min(100, (position / total) * 100) : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden lg:block lg:pl-[15.5rem]">
      <div className="pointer-events-auto relative border-t border-foreground/35 bg-background/92 shadow-[0_-20px_46px_-34px_rgba(30,22,14,0.5)] backdrop-blur-xl">
        <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-foreground/15">
          <span className="block h-full bg-primary" style={{ width: `${percent}%` }} />
        </span>

        <div className="mx-auto grid w-full grid-cols-[minmax(0,18rem)_minmax(0,1fr)_minmax(0,18rem)] items-center gap-8 px-6 pt-3 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/nowplaying"
              aria-label={`Open ${track.title} by ${track.artist}`}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <TrackArtwork
                track={track}
                className="size-11 rounded-[2px] border border-foreground/25"
                iconClassName="size-4"
              />

              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[17px] leading-[1.1] tracking-[-0.01em]">
                  {track.title}
                </span>
                <span className="eyebrow mt-1 block truncate text-[8px] tracking-[0.16em]">
                  {track.artist}
                </span>
              </span>
            </Link>

            <SaveButton track={track} size="sm" />
          </div>

          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-pressed={shuffle}
                aria-label="Shuffle"
                title={shuffle ? "Shuffle on" : "Shuffle off"}
                className={`${control} ${shuffle ? "text-primary" : ""}`}
              >
                <IconArrowsShuffle aria-hidden stroke={1.9} className="size-[17px]" />
              </button>

              <button
                type="button"
                onClick={previousTrack}
                aria-label="Previous track"
                className={control}
              >
                <IconPlayerSkipBack aria-hidden stroke={1.8} className="size-[17px]" />
              </button>

              <button
                type="button"
                onClick={() => void togglePlayback()}
                aria-label={playing ? "Pause" : "Play"}
                className="mx-1 grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_color-mix(in_oklab,var(--primary)_85%,transparent)] outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {loading ? (
                  <IconLoader2 aria-hidden stroke={2} className="size-4 animate-spin" />
                ) : playing ? (
                  <IconPlayerPause aria-hidden stroke={2} className="size-4" />
                ) : (
                  <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void nextTrack()}
                aria-label="Next track"
                className={control}
              >
                <IconPlayerSkipForward aria-hidden stroke={1.8} className="size-[17px]" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-pressed={repeat !== "off"}
                aria-label={repeat === "one" ? "Repeat this track" : "Repeat queue"}
                title={repeat === "one" ? "Repeat this track" : "Repeat queue"}
                className={`${control} ${repeat !== "off" ? "text-primary" : ""}`}
              >
                {repeat === "one" ? (
                  <IconRepeatOnce aria-hidden stroke={1.9} className="size-[17px]" />
                ) : (
                  <IconRepeat aria-hidden stroke={1.9} className="size-[17px]" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-8 shrink-0 text-right font-mono text-[9px] text-muted-foreground tabular-nums">
                {formatDuration(position)}
              </span>
              <ProgressSlider
                position={position}
                duration={total}
                onSeek={seekTo}
                variant="bar"
                className="min-w-0 flex-1"
              />
              <span className="w-8 shrink-0 font-mono text-[9px] text-muted-foreground tabular-nums">
                {formatDuration(total)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1">
            <IconVolume
              aria-hidden
              stroke={1.8}
              className="size-[16px] shrink-0 text-muted-foreground"
            />
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(volume * 100)}
              onChange={(event) => setVolume(Number(event.target.value) / 100)}
              aria-label="Volume"
              className="seek-range seek-range-volume w-20 shrink-0"
            />

            <button
              type="button"
              onClick={() => togglePlayerPanel("lyrics")}
              aria-label="Lyrics"
              title="Lyrics"
              className={control}
            >
              <IconMicrophone2 aria-hidden stroke={1.8} className="size-[17px]" />
            </button>

            <button
              type="button"
              onClick={() => togglePlayerPanel("queue")}
              aria-label={`Queue, ${queue.length} tracks`}
              title="Queue"
              className={`${control} relative`}
            >
              <IconPlaylist aria-hidden stroke={1.8} className="size-[17px]" />
              {queue.length > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 grid min-w-3.5 place-items-center rounded-full bg-primary px-1 text-[8px] leading-[14px] font-bold text-primary-foreground">
                  {queue.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => togglePlayerPanel("menu")}
              aria-label="Player options"
              title="Player options"
              className={control}
            >
              <IconDots aria-hidden stroke={2} className="size-[18px]" />
            </button>

            <Link
              href="/nowplaying"
              aria-label="Open the full now playing page"
              title="Now playing"
              className={control}
            >
              <IconChevronUp aria-hidden stroke={1.9} className="size-[17px]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
