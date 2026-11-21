"use client";

import type { Track } from "@music/providers";
import { useLyrics } from "@/hooks/useLyrics";
import { usePlaybackProgress } from "@/hooks/usePreviewPlayer";
import { activeLineIndex } from "@/lib/lyrics";

/** Three lines around the one being sung, for the Now Playing scroll. */
export function LyricsPreview({ track }: { track: Track }) {
  const { lines, lyrics, status } = useLyrics(track);
  const { position } = usePlaybackProgress(400);

  if (status === "loading") {
    return (
      <div className="space-y-2.5" aria-busy>
        {[82, 64, 74].map((width) => (
          <div
            key={width}
            className="h-3 animate-pulse rounded-full bg-secondary"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <p className="text-[13px] text-muted-foreground">The lyrics service is quiet right now.</p>
    );
  }

  if (status === "empty" || !lyrics) {
    return (
      <p className="text-[13px] text-muted-foreground">No lyrics for this track in the database.</p>
    );
  }

  if (lyrics.instrumental) {
    return (
      <p className="text-[13px] text-muted-foreground">This track is listed as instrumental.</p>
    );
  }

  if (lines.length > 0) {
    const active = activeLineIndex(lines, position);
    const start = Math.max(0, Math.min(Math.max(active, 0), lines.length - 3));
    const visible = lines.slice(start, start + 3);

    return (
      <div className="space-y-1.5">
        {visible.map((line, offset) => {
          const current = start + offset === active;

          return (
            <p
              key={`${line.time}-${line.text}`}
              className={`rounded-lg px-1.5 py-1 text-[15px] leading-snug transition-colors duration-300 ${
                current
                  ? "bg-primary/10 font-semibold text-primary"
                  : start + offset < active
                    ? "text-muted-foreground/60"
                    : "text-foreground/85"
              }`}
            >
              {line.text || "♪"}
            </p>
          );
        })}
      </div>
    );
  }

  return (
    <p className="line-clamp-4 text-[14px] leading-relaxed whitespace-pre-line text-foreground/85">
      {lyrics.plain}
    </p>
  );
}
