"use client";

import type { Track } from "@music/providers";
import { IconArrowRight, IconHeartFilled, IconPlaylist, IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { useLibrary, useRecentTracks } from "@/hooks/usePreviewPlayer";
import { createPlaylist, type Playlist } from "@/lib/library";
import { playQueue } from "@/lib/previewPlayer";

function uniqueArtists(tracks: Track[]) {
  const seen = new Set<string>();

  return tracks
    .filter((track) => track.artistId !== null)
    .filter((track) => {
      if (!track.artistId || seen.has(track.artistId)) {
        return false;
      }

      seen.add(track.artistId);

      return true;
    })
    .slice(0, 10);
}

function totalMinutes(tracks: Track[]): string {
  const minutes = Math.round(tracks.reduce((sum, track) => sum + track.durationSeconds, 0) / 60);

  return minutes > 0 ? `${minutes} min` : "0 min";
}

function PlaylistCard({ playlist }: { playlist: Playlist }) {
  const artwork = playlist.tracks
    .map((track) => track.artworkUrl)
    .filter((url): url is string => Boolean(url))
    .slice(0, 4);

  return (
    <Link
      href={`/library/${playlist.id}`}
      className="group flex flex-col gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <span className="grid aspect-square w-full grid-cols-2 grid-rows-2 overflow-hidden rounded-xl border border-border/50 bg-secondary">
        {artwork.length > 0 ? (
          artwork.map((url) => (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img
              key={url}
              src={url}
              alt=""
              loading="lazy"
              className={`size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
                artwork.length === 1 ? "col-span-2 row-span-2" : ""
              }`}
            />
          ))
        ) : (
          <span className="col-span-2 row-span-2 grid place-items-center text-muted-foreground">
            <IconPlaylist aria-hidden stroke={1.5} className="size-7" />
          </span>
        )}
      </span>

      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{playlist.name}</span>
        <span className="block text-[11px] text-muted-foreground">
          {playlist.tracks.length} {playlist.tracks.length === 1 ? "track" : "tracks"}
        </span>
      </span>
    </Link>
  );
}

export function LibraryView() {
  const router = useRouter();
  const { liked, playlists } = useLibrary();
  const recents = useRecentTracks();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const artists = uniqueArtists([...liked, ...recents]);
  const empty = liked.length === 0 && playlists.length === 0 && recents.length === 0;

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const playlist = createPlaylist(name);

    setName("");
    setCreating(false);
    router.push(`/library/${playlist.id}`);
  }

  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Saved on this device
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">Library</h1>
        </div>

        <button
          type="button"
          onClick={() => setCreating((value) => !value)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:border-border hover:bg-card focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconPlus aria-hidden stroke={2} className="size-3.5" />
          Playlist
        </button>
      </header>

      {creating ? (
        <form
          onSubmit={handleCreate}
          className="-mt-3 flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-2.5 py-1.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25"
        >
          <IconPlaylist
            aria-hidden
            stroke={1.7}
            className="size-4 shrink-0 text-muted-foreground"
          />
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name this playlist"
            aria-label="New playlist name"
            maxLength={48}
            className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground/70"
          />
          <button
            type="submit"
            disabled={name.trim().length === 0}
            className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground outline-none transition-opacity disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Create
          </button>
        </form>
      ) : null}

      {empty ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/60 px-5 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
            <IconHeartFilled aria-hidden stroke={1.4} className="size-5" />
          </span>
          <p className="text-sm font-medium">Your library is waiting</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            Like a track with the heart in the player and it lands here. Playlists you make are kept
            on this device.
          </p>
          <Link
            href="/"
            className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Find music
            <IconArrowRight aria-hidden stroke={1.8} className="size-3.5" />
          </Link>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-primary/15 via-card/70 to-card/40 p-3.5">
        <div className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-[0_12px_28px_-14px_var(--primary)]">
            <IconHeartFilled aria-hidden stroke={1.5} className="size-6" />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold tracking-tight">Liked songs</p>
            <p className="text-[11px] text-muted-foreground">
              {liked.length} {liked.length === 1 ? "track" : "tracks"} · {totalMinutes(liked)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => playQueue(liked)}
            disabled={liked.length === 0}
            className="shrink-0 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Play
          </button>
        </div>
      </section>

      {liked.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-medium">All liked tracks</h2>
            <span className="text-[11px] text-muted-foreground">{totalMinutes(liked)}</span>
          </div>

          <ul className="flex flex-col gap-2">
            {liked.map((track) => (
              <TrackRow key={`liked-${track.id}`} track={track} queue={liked} />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-sm font-medium">Your playlists</h2>
          <span className="text-[11px] text-muted-foreground">{playlists.length}</span>
        </div>

        {playlists.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {playlists.map((playlist) => (
              <li key={playlist.id}>
                <PlaylistCard playlist={playlist} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-border/60 px-3 py-5 text-center text-xs text-muted-foreground">
            No playlists yet. Make one, then add tracks with the Add button in the player.
          </p>
        )}
      </section>

      {recents.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-sm font-medium">Recently played</h2>
            <span className="text-[11px] text-muted-foreground">{recents.length}</span>
          </div>

          <ul className="flex flex-col gap-2">
            {recents.map((track) => (
              <TrackRow key={`recent-${track.id}`} track={track} queue={recents} />
            ))}
          </ul>
        </section>
      ) : null}

      {artists.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <h2 className="px-1 text-sm font-medium">Artists you play</h2>

          <ul className="flex gap-2 overflow-x-auto pb-1">
            {artists.map((track) => (
              <li key={track.artistId} className="shrink-0">
                <Link
                  href={`/artist/${track.artistId}`}
                  className="group flex w-[5.5rem] flex-col items-center gap-1.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="size-[4.25rem] overflow-hidden rounded-full border border-border/50 bg-secondary transition-transform duration-300 group-hover:scale-[1.04]">
                    {track.artworkUrl ? (
                      // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
                      <img
                        src={track.artworkUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="grid size-full place-items-center text-[11px] font-semibold text-muted-foreground">
                        {track.artist.slice(0, 2)}
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-[11px] leading-tight font-medium">
                    {track.artist}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
