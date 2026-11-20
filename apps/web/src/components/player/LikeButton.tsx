"use client";

import type { Track } from "@music/providers";
import { IconHeart, IconHeartFilled } from "@tabler/icons-react";

import { useLibrary } from "@/hooks/usePreviewPlayer";

type LikeButtonProps = {
  track: Track;
  size?: "sm" | "md";
  /** Show the word next to the heart, for the now playing action row. */
  withLabel?: boolean;
  className?: string;
};

export function LikeButton({
  track,
  size = "md",
  withLabel = false,
  className = "",
}: LikeButtonProps) {
  const { isLiked, toggleLiked } = useLibrary();
  const liked = isLiked(track.id);
  const iconSize = size === "sm" ? "size-4" : "size-[18px]";

  return (
    <button
      type="button"
      onClick={() => toggleLiked(track)}
      aria-pressed={liked}
      aria-label={liked ? `Remove ${track.title} from liked songs` : `Like ${track.title}`}
      title={liked ? "Remove from Liked songs" : "Add to Liked songs"}
      className={`group/like inline-flex items-center justify-center gap-1.5 rounded-full outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60 ${
        withLabel ? "px-2 py-1.5 text-[11px] font-medium" : size === "sm" ? "size-8" : "size-9"
      } ${liked ? "text-primary" : "text-muted-foreground hover:text-foreground"} ${className}`}
    >
      <span className="relative grid place-items-center">
        {liked ? (
          <IconHeartFilled
            aria-hidden
            stroke={1.5}
            className={`${iconSize} motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300`}
          />
        ) : (
          <IconHeart
            aria-hidden
            stroke={1.8}
            className={`${iconSize} transition-transform duration-200 group-hover/like:scale-110`}
          />
        )}
      </span>
      {withLabel ? <span>{liked ? "Liked" : "Like"}</span> : null}
    </button>
  );
}
