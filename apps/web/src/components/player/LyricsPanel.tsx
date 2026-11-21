"use client";

import type { Track } from "@music/providers";
import { IconMicrophone2 } from "@tabler/icons-react";

import { useLyrics } from "@/hooks/useLyrics";
import { usePlaybackProgress } from "@/hooks/usePreviewPlayer";
import { activeLineIndex } from "@/lib/lyrics";

export function LyricsPanel({ track }: { track: Track }) {
  const { position } = usePlaybackProgress(300);
  const { lyrics, lines, status, retry } = useLyrics(track);

  const activeIndex = activeLineIndex(lines, position);

  if (status === "loading") {
    return (
      <div className="space-y-2.5 px-2 py-6" aria-busy>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="h-3 animate-pulse rounded-full bg-secondary"
            style={{ width: `${[78, 62, 88, 54, 70, 46][row]}%` }}
          />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <p className="text-sm font-medium">The lyrics service is quiet</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Try again
        </button>
      </div>
    );
  }

  if (status === "empty" || !lyrics) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
        <IconMicrophone2 aria-hidden stroke={1.5} className="size-7 text-muted-foreground" />
        <p className="text-sm font-medium">No lyrics for this one</p>
        <p className="max-w-[17rem] text-xs leading-relaxed text-muted-foreground">
          {track.title} by {track.artist} is not in the lyrics database. Instrumental tracks usually
          are not listed at all.
        </p>
      </div>
    );
  }

  if (lyrics.instrumental) {
    return (
      <p className="px-6 py-10 text-center text-sm text-muted-foreground">
        This track is listed as instrumental.
      </p>
    );
  }

  if (lines.length > 0) {
    return (
      <div className="px-2 py-2">
        {lines.map((line, index) => (
          <p
            key={`${line.time}-${line.text}`}
            className={`rounded-lg px-2 py-1.5 text-[15px] leading-snug transition-colors duration-300 ${
              index === activeIndex
                ? "bg-primary/10 font-semibold text-primary"
                : index < activeIndex
                  ? "text-muted-foreground/70"
                  : "text-foreground/90"
            }`}
          >
            {line.text || "♪"}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="px-2 py-2">
      <p className="px-2 pb-3 text-[11px] leading-relaxed text-muted-foreground">
        These lyrics are not timed to the track.
      </p>
      <p className="px-2 pb-4 whitespace-pre-line text-[15px] leading-relaxed">{lyrics.plain}</p>
    </div>
  );
}
