"use client";

import type { Track } from "@music/providers";
import { IconMusic } from "@tabler/icons-react";
import { useState } from "react";

type TrackArtworkProps = {
  track: Track;
  /** Size, border and radius live here; the image always fills the box. */
  className?: string;
  iconClassName?: string;
};

/**
 * Player artwork with a printed fallback. Audius rotates artwork between CDN
 * hosts and a dead URL used to leave a broken-image glyph on the dock.
 */
export function TrackArtwork({
  track,
  className = "",
  iconClassName = "size-4",
}: TrackArtworkProps) {
  /* Remember which URL failed, not that something failed: a new track's
     artwork is then tried without an effect to reset the flag. */
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(track.artworkUrl) && failedUrl !== track.artworkUrl;

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden bg-secondary text-muted-foreground ${className}`}
    >
      {track.artworkUrl && showImage ? (
        // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
        <img
          src={track.artworkUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedUrl(track.artworkUrl)}
        />
      ) : (
        <IconMusic aria-hidden stroke={1.5} className={iconClassName} />
      )}
    </span>
  );
}
