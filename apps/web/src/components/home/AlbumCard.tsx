import type { Album } from "@music/providers";
import { IconAlbum } from "@tabler/icons-react";

export function AlbumCard({ album }: { album: Album }) {
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border/50 bg-secondary">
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
        {album.trackCount} {album.trackCount === 1 ? "track" : "tracks"}
      </p>
    </>
  );

  return (
    <div className="group w-[9.5rem] shrink-0">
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
