"use client";

import type { Album } from "@music/providers";
import { IconAlbum } from "@tabler/icons-react";
import { useState } from "react";

/** One release: a printed square sleeve, with every word kept below the cover. */
export function AlbumCard({
  album,
  className = "w-36 shrink-0",
}: {
  album: Album;
  /** The rails want a fixed width; a grid wants the cell. */
  className?: string;
}) {
  /* Audius rotates artwork between CDN hosts and some of them expire, so a
     dead URL should leave the sleeve, not a broken-image glyph. */
  const [failed, setFailed] = useState(false);
  const showCover = Boolean(album.artworkUrl) && !failed;

  const body = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-[3px] border border-foreground/20 bg-secondary shadow-[var(--shadow-sheet)] transition-all duration-500 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)]">
        {showCover ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
          <img
            src={album.artworkUrl ?? ""}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <IconAlbum aria-hidden className="size-8" />
          </span>
        )}
      </div>

      <p className="mt-2.5 line-clamp-2 text-[13px] leading-snug font-medium tracking-[-0.005em]">
        {album.title}
      </p>
      <p className="eyebrow mt-1 truncate text-[8px] tracking-[0.14em]">
        Album · {album.artist || "Unknown artist"} · {album.trackCount}{" "}
        {album.trackCount === 1 ? "track" : "tracks"}
      </p>
    </>
  );

  return (
    <div className={`group ${className}`}>
      {album.permalinkUrl ? (
        <a
          href={album.permalinkUrl}
          target="_blank"
          rel="noreferrer"
          className="block rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  );
}
