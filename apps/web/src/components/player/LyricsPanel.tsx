"use client";

import type { Track } from "@music/providers";
import { formatDuration } from "@music/shared";
import {
  IconMicrophone2,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconVolume,
} from "@tabler/icons-react";
import { useEffect, useRef } from "react";

import { useLyrics } from "@/hooks/useLyrics";
import { usePlaybackProgress, usePreviewPlayer } from "@/hooks/usePreviewPlayer";
import { activeLineIndex } from "@/lib/lyrics";
import { nextTrack, previousTrack, setVolume, togglePlayback } from "@/lib/previewPlayer";

import { TrackArtwork } from "./TrackArtwork";

/**
 * The lyrics panel is a listening spread: the sleeve and its transport on the
 * left, the words on the right, with the line being sung lifted out of the
 * column and everything else dropped back. On a phone it stacks.
 */
export function LyricsPanel({ track }: { track: Track }) {
  const { position, duration } = usePlaybackProgress(250);
  const { playingId, volume } = usePreviewPlayer();
  const { lyrics, lines, status, retry } = useLyrics(track);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLParagraphElement | null)[]>([]);

  const activeIndex = activeLineIndex(lines, position);
  const playing = playingId === track.id;
  const total = duration > 0 ? duration : track.durationSeconds;
  const percent = total > 0 ? Math.min(100, Math.max(0, (position / total) * 100)) : 0;

  /* The sung line stays in the middle of the column, not at its edge. */
  useEffect(() => {
    const container = scrollRef.current;
    const line = lineRefs.current[activeIndex];

    if (!container || !line) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    container.scrollTo({
      top: line.offsetTop - container.clientHeight / 2 + line.offsetHeight / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [activeIndex]);

  const sleeve = (
    <button
      type="button"
      onClick={() => void togglePlayback()}
      aria-label={playing ? "Pause" : "Play"}
      className="relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-[0.98]"
      style={{
        background: `conic-gradient(var(--primary) ${percent}%, color-mix(in oklab, var(--foreground) 14%, transparent) ${percent}% 100%)`,
        padding: 3,
      }}
    >
      <span className="block rounded-full bg-popover p-[3px]">
        <TrackArtwork
          track={track}
          className="size-24 rounded-full border-0 sm:size-36"
          iconClassName="size-7"
        />
      </span>
      <span className="absolute inset-0 grid place-items-center rounded-full bg-background/45 opacity-0 transition-opacity duration-200 hover:opacity-100">
        {playing ? (
          <IconPlayerPause aria-hidden stroke={2} className="size-7 text-foreground" />
        ) : (
          <IconPlayerPlay aria-hidden stroke={2} className="size-7 text-foreground" />
        )}
      </span>
    </button>
  );

  const transport = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={previousTrack}
        aria-label="Previous track"
        className="grid size-9 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-90"
      >
        <IconPlayerSkipBack aria-hidden stroke={1.9} className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => void togglePlayback()}
        aria-label={playing ? "Pause" : "Play"}
        className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        {playing ? (
          <IconPlayerPause aria-hidden stroke={2} className="size-[18px]" />
        ) : (
          <IconPlayerPlay aria-hidden stroke={2} className="size-[18px]" />
        )}
      </button>

      <button
        type="button"
        onClick={nextTrack}
        aria-label="Next track"
        className="grid size-9 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-90"
      >
        <IconPlayerSkipForward aria-hidden stroke={1.9} className="size-4" />
      </button>

      <span className="ml-1 font-mono text-[10px] text-muted-foreground tabular-nums">
        {formatDuration(position)} / {formatDuration(total)}
      </span>
    </div>
  );

  const volumeRow = (
    <label className="flex w-full max-w-[12rem] items-center gap-2">
      <IconVolume aria-hidden stroke={1.8} className="size-4 shrink-0 text-muted-foreground" />
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(volume * 100)}
        onChange={(event) => setVolume(Number(event.target.value) / 100)}
        aria-label="Volume"
        className="seek-range seek-range-volume min-w-0 flex-1"
      />
    </label>
  );

  const credit = lyrics?.source ? (
    <p className="eyebrow mt-3 text-[7.5px] text-muted-foreground">
      {lyrics.instrumental ? "Listed as instrumental" : "Lyrics"} · {lyrics.source}
    </p>
  ) : null;

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-5" aria-busy>
        <div className="flex items-center gap-4">
          <div className="size-24 shrink-0 animate-pulse rounded-full bg-secondary sm:size-36" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-secondary" />
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-secondary/70" />
            <div className="h-9 w-32 animate-pulse rounded-full bg-secondary/60" />
          </div>
        </div>
        <div className="space-y-3">
          {[92, 74, 86, 60, 78, 52, 68].map((width, index) => (
            <div
              key={width}
              className="h-3.5 animate-pulse rounded-full bg-secondary"
              style={{ width: `${width}%`, opacity: 1 - index * 0.1 }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-start gap-2 px-2 py-8">
        <p className="font-display text-[19px] leading-tight">The lyrics services are quiet</p>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          LRCLIB and lyrics.ovh both missed this one. A retry often finds it.
        </p>
        <button
          type="button"
          onClick={retry}
          className="eyebrow mt-1 border-b border-foreground/40 pb-0.5 text-foreground outline-none transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Try the line again
        </button>
      </div>
    );
  }

  if (status === "empty" || !lyrics) {
    return (
      <div className="flex flex-col items-start gap-2 px-2 py-8">
        <IconMicrophone2 aria-hidden stroke={1.5} className="size-7 text-muted-foreground" />
        <p className="font-display text-[19px] leading-tight">No lyrics for this one</p>
        <p className="max-w-[22rem] text-[12px] leading-relaxed text-muted-foreground">
          {track.title} by {track.artist} is not in any of the key-less databases. Instrumental
          tracks usually are not listed at all.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
      <aside className="flex flex-col gap-4 sm:w-[15rem] sm:shrink-0">
        <div className="flex items-center gap-4 sm:flex-col sm:items-start">
          {sleeve}
          <div className="min-w-0">
            <p className="truncate font-display text-[21px] leading-[1.1] tracking-[-0.015em]">
              {track.title}
            </p>
            <p className="eyebrow mt-1 truncate text-[8px] tracking-[0.16em]">{track.artist}</p>
          </div>
        </div>

        {transport}
        {volumeRow}
      </aside>

      <section className="relative min-w-0 flex-1">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-popover to-transparent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-popover to-transparent"
        />

        {lyrics.instrumental ? (
          <p className="px-2 py-10 text-center font-display text-[19px] text-muted-foreground">
            This track is listed as instrumental.
          </p>
        ) : lines.length > 0 ? (
          <div
            ref={scrollRef}
            className="max-h-[46svh] overflow-y-auto overscroll-contain py-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {lines.map((line, index) => {
              const current = index === activeIndex;

              return (
                <p
                  key={`${line.time}-${line.text}`}
                  ref={(node) => {
                    lineRefs.current[index] = node;
                  }}
                  aria-current={current ? "true" : undefined}
                  className={`px-1 py-[0.35rem] leading-snug transition-[color,font-size,opacity,transform] duration-300 ${
                    current
                      ? "scale-[1.01] font-display text-[21px] font-semibold tracking-[-0.01em] text-foreground"
                      : index < activeIndex
                        ? "text-[15px] text-muted-foreground/45"
                        : "text-[15px] text-muted-foreground/75"
                  }`}
                >
                  {line.text || "♪"}
                </p>
              );
            })}
          </div>
        ) : (
          <div className="py-2">
            <p className="eyebrow mb-2 text-[8px] text-muted-foreground">Not timed to the track</p>
            <p className="max-h-[46svh] overflow-y-auto whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">
              {lyrics.plain}
            </p>
          </div>
        )}

        {credit}
      </section>
    </div>
  );
}
