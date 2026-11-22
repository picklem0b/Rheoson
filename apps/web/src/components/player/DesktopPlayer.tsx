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

import { useLyrics } from "@/hooks/useLyrics";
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
import { trackKind } from "@/lib/trackKind";
import { playableSeconds } from "@/lib/trackPlayback";

import { ProgressSlider } from "./ProgressSlider";
import { SaveButton } from "./SaveButton";
import { TrackArtwork } from "./TrackArtwork";

const control =
  "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-[background-color,color,transform] duration-200 hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90";

/**
 * The desktop transport: a floating glass dock along the floor of the window,
 * beside the rail. What is playing sits on the left with its format label, the
 * transport and the seek rule keep the middle, and the room controls (volume,
 * words, queue, options, expand) close the bar on the right.
 */
export function DesktopPlayer() {
  const { track, playingId, loadingId, queue, shuffle, repeat, volume } = usePreviewPlayer();
  const { position, duration } = usePlaybackProgress(500);
  /* Lyrics only exist for the track on the deck, so this is the one place the
     app can say "lyrics available" without a request per row. */
  const lyrics = useLyrics(track);
  const hasLyrics =
    lyrics.status === "ready" && lyrics.lyrics !== null && !lyrics.lyrics.instrumental;

  if (!track) {
    return null;
  }

  const playing = playingId === track.id;
  const loading = loadingId === track.id;
  const total = duration > 0 ? duration : playableSeconds(track);
  const percent = total > 0 ? Math.min(100, (position / total) * 100) : 0;
  const format = trackKind(track);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden pb-4 lg:block lg:pl-[15.5rem]">
      <div className="pointer-events-auto mx-auto w-full max-w-6xl px-5">
        <div className="glass relative overflow-hidden rounded-[24px] px-3.5 pt-3 pb-2.5">
          {/* The seek rule is the dock's own hairline, filled to the playhead. */}
          <span
            aria-hidden
            className="absolute inset-x-4 top-0 h-[3px] overflow-hidden rounded-full bg-foreground/10"
          >
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </span>

          <div className="grid grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,16rem)] items-center gap-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/nowplaying"
                aria-label={`Open ${track.title} by ${track.artist}`}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <TrackArtwork
                  track={track}
                  className="size-12 rounded-[12px] border border-foreground/15 shadow-[var(--shadow-sheet)]"
                  iconClassName="size-4"
                />

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      title={format.reason}
                      className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.08em] text-primary uppercase"
                    >
                      {format.label}
                    </span>
                    {hasLyrics ? (
                      <span
                        title="Lyrics available"
                        className="shrink-0 rounded-full border border-foreground/20 px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
                      >
                        Lyrics
                      </span>
                    ) : null}
                    <span className="eyebrow truncate text-[8px] tracking-[0.14em] text-muted-foreground">
                      {track.artist}
                    </span>
                  </span>
                  <span className="mt-1 block truncate font-display text-[17px] leading-none tracking-[-0.01em]">
                    {track.title}
                  </span>
                </span>
              </Link>

              <SaveButton track={track} size="sm" />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center justify-center gap-2">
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
                  <IconPlayerSkipBack aria-hidden stroke={1.8} className="size-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayback()}
                  aria-label={playing ? "Pause" : "Play"}
                  className="mx-1 grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_24px_-10px_var(--primary)] outline-none transition-transform hover:scale-105 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {loading ? (
                    <IconLoader2 aria-hidden stroke={2} className="size-[18px] animate-spin" />
                  ) : playing ? (
                    <IconPlayerPause aria-hidden stroke={2} className="size-[18px]" />
                  ) : (
                    <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-[18px]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void nextTrack()}
                  aria-label="Next track"
                  className={control}
                >
                  <IconPlayerSkipForward aria-hidden stroke={1.8} className="size-[18px]" />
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

            <div className="flex items-center justify-end gap-0.5">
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
    </div>
  );
}
