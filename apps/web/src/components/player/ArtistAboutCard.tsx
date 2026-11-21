"use client";

import type { Artist, Track } from "@music/providers";
import { IconChevronRight, IconUserCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type AboutPayload = {
  artist?: Artist;
  trackCount?: number;
  topTrack?: Track | null;
  error?: string;
};

type Props = {
  artistId: string | null;
  artistName: string;
  artworkUrl: string | null;
};

/** The card that sits under the cover on Now Playing and opens the artist page. */
export function ArtistAboutCard({ artistId, artistName, artworkUrl }: Props) {
  const [payload, setPayload] = useState<AboutPayload>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!artistId) {
      return;
    }

    const controller = new AbortController();

    setFailed(false);

    fetch(`/api/artist/${encodeURIComponent(artistId)}?about=1`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as AboutPayload | null;

        if (!response.ok) {
          throw new Error(body?.error ?? "No profile");
        }

        setPayload(body ?? {});
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      });

    return () => controller.abort();
  }, [artistId]);

  const artist = payload.artist;
  const art = artist?.artworkUrl ?? artworkUrl;
  const name = artist?.name ?? artistName;
  const trackCount = payload.trackCount;

  const body = (
    <>
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border/60 bg-secondary shadow-[0_14px_30px_-18px_rgba(0,0,0,0.8)]">
        {art ? (
          // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
          <img src={art} alt="" className="size-full object-cover" />
        ) : (
          <IconUserCircle aria-hidden stroke={1.4} className="size-7 text-muted-foreground" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          About the artist
        </span>
        <span className="mt-0.5 block truncate text-[17px] leading-tight font-semibold tracking-tight">
          {name}
        </span>
        <span className="mt-1 block truncate text-[11px] text-muted-foreground">
          {artist?.handle ? `@${artist.handle}` : "Artist"}
          {typeof trackCount === "number"
            ? ` · ${trackCount} ${trackCount === 1 ? "track" : "tracks"} in the catalogue`
            : failed
              ? " · Profile unavailable right now"
              : artistId
                ? " · Loading the catalogue…"
                : " · No catalogue profile"}
        </span>
      </span>

      {artistId ? (
        <IconChevronRight
          aria-hidden
          stroke={1.8}
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        />
      ) : null}
    </>
  );

  const shell =
    "relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border border-border/50 bg-card/50 p-3.5";

  return artistId ? (
    <Link
      href={`/artist/${artistId}`}
      className={`${shell} group outline-none transition-colors hover:border-border hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring/60`}
    >
      {art ? (
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {/* biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts */}
          <img src={art} alt="" className="size-full scale-150 object-cover opacity-20 blur-2xl" />
        </span>
      ) : null}
      {body}
    </Link>
  ) : (
    <div className={shell}>{body}</div>
  );
}
