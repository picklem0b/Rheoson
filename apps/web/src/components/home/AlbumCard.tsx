import type { Album } from "@music/providers";
import { IconAlbum } from "@tabler/icons-react";

/** One release: a plain square sleeve, with every word kept below the cover. */
export function AlbumCard({ album }: { album: Album }) {
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-border/50 bg-secondary shadow-[0_12px_30px_-24px_rgba(0,0,0,0.9)]">
        {album.artworkUrl ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
          <img
            src={album.artworkUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid size-full place-items-center text-muted-foreground">
            <IconAlbum aria-hidden className="size-8" />
          </span>
        )}
      </div>

      <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-medium">{album.title}</p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
        Album · {album.artist || "Unknown artist"} · {album.trackCount}{" "}
        {album.trackCount === 1 ? "track" : "tracks"}
      </p>
    </>
  );

  return (
    <div className="group w-36 shrink-0">
      {album.permalinkUrl ? (
        <a
          href={album.permalinkUrl}
          target="_blank"
          rel="noreferrer"
          className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  );
}
