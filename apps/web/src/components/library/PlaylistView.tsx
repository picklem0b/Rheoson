"use client";

import type { Track } from "@music/providers";
import {
  IconArrowLeft,
  IconCheck,
  IconPencil,
  IconPlayerPlay,
  IconPlaylist,
  IconPlus,
  IconTrash,
  IconUsersGroup,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { TrackRow } from "@/components/search/TrackRow";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBlends } from "@/hooks/useBlends";
import { useHiddenTracks } from "@/hooks/useHiddenTracks";
import { useLibrary } from "@/hooks/usePreviewPlayer";
import { ensureFriendId } from "@/lib/friends/client";
import {
  addTrackToPlaylist,
  deletePlaylist,
  formatPlaylistDuration,
  playlistGenres,
  removeTrackFromPlaylist,
} from "@/lib/library";
import { playQueue } from "@/lib/previewPlayer";
import { AddSongs } from "./AddSongs";

function totalSeconds(tracks: Track[]): number {
  return tracks.reduce((sum, track) => sum + track.durationSeconds, 0);
}

function GenreRow({ tracks }: { tracks: Track[] }) {
  const genres = playlistGenres(tracks);

  if (genres.length === 0) {
    return null;
  }

  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-1">
      {genres.slice(0, 3).map((genre) => (
        <span
          key={genre}
          className="max-w-[8rem] truncate rounded-md bg-secondary px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          {genre}
        </span>
      ))}
      {genres.length > 3 ? (
        <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">
          +{genres.length - 3}
        </span>
      ) : null}
    </span>
  );
}

export function PlaylistView({ playlistId }: { playlistId: string }) {
  const router = useRouter();
  const { playlists } = useLibrary();
  const blends = useBlends();
  const { hidden } = useHiddenTracks();
  const [mounted, setMounted] = useState(false);
  const [adding, setAdding] = useState(false);
  const [myId, setMyId] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [dialog, setDialog] = useState<"playlist" | "blend" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const playlist = playlists.find((item) => item.id === playlistId);
  const blend = blends.blends.find((item) => item.id === playlistId);

  useEffect(() => {
    setMounted(true);
    setMyId(ensureFriendId());
  }, []);

  /* A different collection starts with none of the last one's panels open. */
  useEffect(() => {
    if (!playlistId) {
      return;
    }

    setAdding(false);
    setRenaming(false);
    setDialog(null);
    setNotice(null);
  }, [playlistId]);

  /* Playlists live in localStorage and blends on the server, so the server
     render cannot know this collection yet. */
  if (!mounted) {
    return <div aria-hidden className="h-44 animate-pulse rounded-2xl bg-secondary/50" />;
  }

  if (playlist) {
    /* Hidden tracks stay visible as disabled rows; only playback skips them. */
    const visible = playlist.tracks;
    const playable = visible.filter((track) => !hidden.includes(track.id));

    return (
      <div className="flex flex-col gap-6">
        <CollectionHeader
          label="Playlist"
          name={playlist.name}
          tracks={playlist.tracks}
          playable={playable}
          countLabel={`${playlist.tracks.length} ${
            playlist.tracks.length === 1 ? "track" : "tracks"
          }`}
        >
          <button
            type="button"
            onClick={() => setAdding((value) => !value)}
            aria-expanded={adding}
            className="inline-flex items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconPlus aria-hidden stroke={2} className="size-3.5" />
            Add songs
          </button>

          <button
            type="button"
            onClick={() => setDialog("playlist")}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
            Delete
          </button>
        </CollectionHeader>

        {adding ? (
          <>
            <AddSongs
              existing={playlist.tracks}
              onAdd={(track) => {
                addTrackToPlaylist(playlist.id, track);
                setNotice(`Added ${track.title}`);
              }}
            />
            {notice ? (
              <p role="status" className="-mt-3 text-[11px] text-primary">
                {notice}
              </p>
            ) : null}
          </>
        ) : null}

        {visible.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {visible.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                queue={playable}
                onRemove={() => removeTrackFromPlaylist(playlist.id, track.id)}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/60 px-5 py-10 text-center">
            <p className="text-sm font-medium">Nothing here yet</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Search above and tap a track to put it in this playlist.
            </p>
          </div>
        )}

        <ConfirmDialog
          open={dialog === "playlist"}
          title={`Delete “${playlist.name}”?`}
          description="This playlist and its track list are removed from this device. It cannot be undone, and the songs themselves stay in the catalogue."
          confirmLabel="Delete playlist"
          onConfirm={() => {
            deletePlaylist(playlist.id);
            setDialog(null);
            router.push("/library");
          }}
          onCancel={() => setDialog(null)}
        />
      </div>
    );
  }

  if (blend) {
    const isOwner = blend.owner === myId;
    const visible = blend.tracks;
    const playable = visible.filter((track) => !hidden.includes(track.id));

    return (
      <div className="flex flex-col gap-6">
        <CollectionHeader
          label="Blend"
          name={blend.name}
          tracks={blend.tracks}
          playable={playable}
          countLabel={`${blend.tracks.length} ${blend.tracks.length === 1 ? "track" : "tracks"}`}
        >
          <button
            type="button"
            onClick={() => setAdding((value) => !value)}
            aria-expanded={adding}
            className="inline-flex items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <IconPlus aria-hidden stroke={2} className="size-3.5" />
            Add songs
          </button>

          {isOwner ? (
            <button
              type="button"
              onClick={() => {
                setDraftName(blend.name);
                setRenaming(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconPencil aria-hidden stroke={1.9} className="size-3.5" />
              Rename
            </button>
          ) : null}

          {isOwner ? (
            <button
              type="button"
              onClick={() => setDialog("blend")}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconTrash aria-hidden stroke={1.8} className="size-3.5" />
              Delete
            </button>
          ) : null}
        </CollectionHeader>

        <div className="flex flex-wrap items-center gap-1.5">
          {blend.members.map((member) => (
            <span
              key={member.id}
              className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/50 px-2 py-1 text-[11px] font-medium"
            >
              <span
                aria-hidden
                className="grid size-4 place-items-center rounded-full bg-primary/20 text-[8px] font-bold text-primary uppercase"
              >
                {member.name.slice(0, 1)}
              </span>
              {member.name}
            </span>
          ))}
          <span className="text-[11px] text-muted-foreground">everyone here can add songs</span>
        </div>

        {renaming ? (
          <form
            onSubmit={async (event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();

              if (draftName.trim().length === 0) {
                return;
              }

              await blends.rename(blend.id, draftName);
              setRenaming(false);
            }}
            className="-mt-3 flex items-center gap-2 rounded-xl border border-primary/40 bg-card/60 px-2.5 py-1.5 ring-1 ring-primary/20"
          >
            <IconUsersGroup
              aria-hidden
              stroke={1.7}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <input
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              aria-label="Blend name"
              name="blendName"
              autoComplete="off"
              maxLength={48}
              className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconCheck aria-hidden stroke={2.2} className="size-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={() => setRenaming(false)}
              aria-label="Cancel rename"
              className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <IconX aria-hidden stroke={2.2} className="size-3.5" />
            </button>
          </form>
        ) : null}

        {adding ? (
          <AddSongs
            existing={blend.tracks}
            onAdd={(track) => {
              void blends.addTrack(blend.id, track).then(() => setNotice(`Added ${track.title}`));
            }}
          />
        ) : null}

        {notice ? (
          <p role="status" className="-mt-3 text-[11px] text-primary">
            {notice}
          </p>
        ) : null}

        {visible.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {visible.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                queue={playable}
                onRemove={() => void blends.removeTrack(blend.id, track.id)}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/60 px-5 py-10 text-center">
            <p className="text-sm font-medium">This blend is empty</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Add the first song — everyone in the blend sees it and can add their own.
            </p>
          </div>
        )}

        <ConfirmDialog
          open={dialog === "blend"}
          title={`Delete “${blend.name}”?`}
          description="The blend and every song in it disappear for all of its members. This cannot be undone."
          confirmLabel="Delete blend"
          onConfirm={async () => {
            await blends.remove(blend.id);
            setDialog(null);
            router.push("/library");
          }}
          onCancel={() => setDialog(null)}
        />
      </div>
    );
  }

  if (blends.status === "loading" || blends.status === "idle") {
    return <div aria-hidden className="h-44 animate-pulse rounded-2xl bg-secondary/50" />;
  }

  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <IconPlaylist aria-hidden stroke={1.5} className="size-5" />
      </span>
      <p className="text-sm font-medium">This collection is not here</p>
      <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
        Playlists are stored in this browser and blends only open for their members.
      </p>
      <Link
        href="/library"
        className="mt-1 inline-flex items-center gap-1 rounded-lg border border-border/60 px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconArrowLeft aria-hidden stroke={1.9} className="size-3.5" />
        Back to Library
      </Link>
    </div>
  );
}

type HeaderProps = {
  label: string;
  name: string;
  tracks: Track[];
  /** What Play all actually queues: hidden tracks are left out. */
  playable?: Track[];
  countLabel: string;
  children: React.ReactNode;
};

function CollectionHeader({
  label,
  name,
  tracks,
  playable = tracks,
  countLabel,
  children,
}: HeaderProps) {
  const artwork = tracks.find((track) => track.artworkUrl)?.artworkUrl ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-primary/30 to-secondary text-primary shadow-[0_16px_34px_-20px_rgba(0,0,0,0.7)]">
          {artwork ? (
            // biome-ignore lint/performance/noImgElement: Audius artwork rotates between CDN hosts
            <img src={artwork} alt="" className="size-full object-cover" />
          ) : (
            <IconPlaylist aria-hidden stroke={1.5} className="size-8" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {label}
          </p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight">{name}</h1>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {countLabel} · {formatPlaylistDuration(totalSeconds(tracks))}
          </p>
          <GenreRow tracks={tracks} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => playQueue(playable)}
          disabled={playable.length === 0}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <IconPlayerPlay aria-hidden stroke={2} className="size-3.5" />
          Play all
        </button>

        {children}
      </div>
    </div>
  );
}
