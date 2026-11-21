"use client";

import type { Track } from "@music/providers";
import { IconBookmark, IconBookmarkFilled } from "@tabler/icons-react";

import { useLibrary } from "@/hooks/usePreviewPlayer";

type SaveButtonProps = {
  track: Track;
  size?: "sm" | "md";
  /** Show the word next to the bookmark, for the now playing action row. */
  withLabel?: boolean;
  className?: string;
};

/** The one save control: it writes to the same library the Library tab reads. */
export function SaveButton({
  track,
  size = "md",
  withLabel = false,
  className = "",
}: SaveButtonProps) {
  const { isSaved, toggleSaved } = useLibrary();
  const saved = isSaved(track.id);
  const iconSize = size === "sm" ? "size-4" : "size-[18px]";

  return (
    <button
      type="button"
      onClick={() => toggleSaved(track)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${track.title} from saved songs` : `Save ${track.title}`}
      title={saved ? "Remove from saved songs" : "Save to your library"}
      className={`group/save inline-flex items-center justify-center gap-1.5 rounded-full outline-none transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60 ${
        withLabel ? "px-2 py-1.5 text-[11px] font-medium" : size === "sm" ? "size-8" : "size-9"
      } ${saved ? "text-primary" : "text-muted-foreground hover:text-foreground"} ${className}`}
    >
      <span className="relative grid place-items-center">
        {saved ? (
          <IconBookmarkFilled
            aria-hidden
            stroke={1.5}
            className={`${iconSize} motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300`}
          />
        ) : (
          <IconBookmark
            aria-hidden
            stroke={1.8}
            className={`${iconSize} transition-transform duration-200 group-hover/save:-translate-y-0.5`}
          />
        )}
      </span>
      {withLabel ? <span>{saved ? "Saved" : "Save"}</span> : null}
    </button>
  );
}
