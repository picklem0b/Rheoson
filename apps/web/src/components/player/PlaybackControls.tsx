"use client";

import {
  IconArrowsShuffle,
  IconLoader2,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconRepeat,
  IconRepeatOnce,
} from "@tabler/icons-react";

import { usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import {
  cycleRepeat,
  nextTrack,
  previousTrack,
  togglePlayback,
  toggleShuffle,
} from "@/lib/previewPlayer";

const skip =
  "grid size-10 place-items-center rounded-full text-foreground/85 outline-none transition-all duration-200 hover:bg-secondary hover:text-foreground active:scale-90 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60";

const mode =
  "relative grid size-9 place-items-center rounded-full outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60";

export function PlaybackControls() {
  const { track, playingId, loadingId, shuffle, repeat } = usePreviewPlayer();
  const playing = track ? playingId === track.id : false;
  const loading = track ? loadingId === track.id : false;

  return (
    <div className="flex items-center justify-center gap-1">
      <button
        type="button"
        onClick={toggleShuffle}
        aria-pressed={shuffle}
        aria-label="Shuffle"
        title={shuffle ? "Shuffle on" : "Shuffle off"}
        className={`${mode} ${
          shuffle ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <IconArrowsShuffle aria-hidden stroke={1.9} className="size-[18px]" />
        {shuffle ? (
          <span aria-hidden className="absolute -bottom-0.5 size-1 rounded-full bg-primary" />
        ) : null}
      </button>

      <button
        type="button"
        onClick={previousTrack}
        disabled={!track}
        aria-label="Previous track"
        className={skip}
      >
        <IconPlayerSkipBack aria-hidden stroke={1.8} className="size-5" />
      </button>

      <button
        type="button"
        onClick={() => void togglePlayback()}
        disabled={!track}
        aria-label={playing ? "Pause" : "Play"}
        className="mx-1 grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_30px_-12px_var(--primary)] outline-none transition-transform duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        {loading ? (
          <IconLoader2 aria-hidden stroke={2} className="size-6 animate-spin" />
        ) : playing ? (
          <IconPlayerPause aria-hidden stroke={2} className="size-6" />
        ) : (
          <IconPlayerPlay aria-hidden stroke={2} className="ml-0.5 size-6" />
        )}
      </button>

      <button
        type="button"
        onClick={() => void nextTrack()}
        disabled={!track}
        aria-label="Next track"
        className={skip}
      >
        <IconPlayerSkipForward aria-hidden stroke={1.8} className="size-5" />
      </button>

      <button
        type="button"
        onClick={cycleRepeat}
        aria-label={
          repeat === "one" ? "Repeat this track" : repeat === "all" ? "Repeat queue" : "Repeat off"
        }
        title={
          repeat === "one" ? "Repeat this track" : repeat === "all" ? "Repeat queue" : "Repeat off"
        }
        aria-pressed={repeat !== "off"}
        className={`${mode} ${
          repeat !== "off"
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {repeat === "one" ? (
          <IconRepeatOnce aria-hidden stroke={1.9} className="size-[18px]" />
        ) : (
          <IconRepeat aria-hidden stroke={1.9} className="size-[18px]" />
        )}
        {repeat === "all" ? (
          <span aria-hidden className="absolute -bottom-0.5 size-1 rounded-full bg-primary" />
        ) : null}
      </button>
    </div>
  );
}
