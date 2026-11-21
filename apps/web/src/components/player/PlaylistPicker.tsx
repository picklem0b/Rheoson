"use client";

import type { Track } from "@music/providers";
import { IconCheck, IconPlaylist, IconPlus } from "@tabler/icons-react";
import { useState } from "react";

import { useLibrary } from "@/hooks/usePreviewPlayer";
import { addTrackToPlaylist, createPlaylist } from "@/lib/library";

type PlaylistPickerProps = {
  track: Track;
  /** Called once a playlist actually received the track, so a caller can close. */
  onAdded?: () => void;
};

export function PlaylistPicker({ track, onAdded }: PlaylistPickerProps) {
  const { playlists } = useLibrary();
  const [name, setName] = useState("");
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleAdd(playlistId: string, playlistName: string) {
    const added = addTrackToPlaylist(playlistId, track);

    setAddedTo(playlistId);
    setNotice(added ? `Added to ${playlistName}` : `${track.title} is already in ${playlistName}`);

    if (added) {
      onAdded?.();
    }
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const playlist = createPlaylist(name, [track]);

    setName("");
    setAddedTo(playlist.id);
    setNotice(`Created ${playlist.name} and added ${track.title}`);
    onAdded?.();
  }

  return (
    <div className="flex flex-col gap-3 pb-2">
      {notice ? (
        <p
          role="status"
          className="rounded-lg bg-primary/10 px-3 py-2 text-[11px] font-medium text-primary"
        >
          {notice}
        </p>
      ) : null}

      {playlists.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {playlists.map((playlist) => (
            <li key={playlist.id}>
              <button
                type="button"
                onClick={() => handleAdd(playlist.id, playlist.name)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground">
                  <IconPlaylist aria-hidden stroke={1.7} className="size-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{playlist.name}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {playlist.tracks.length} {playlist.tracks.length === 1 ? "track" : "tracks"}
                  </span>
                </span>

                {addedTo === playlist.id ? (
                  <IconCheck aria-hidden stroke={2.2} className="size-4 shrink-0 text-primary" />
                ) : (
                  <IconPlus
                    aria-hidden
                    stroke={2}
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-2 text-xs leading-relaxed text-muted-foreground">
          No playlists yet. Name one below and {track.title} is its first track.
        </p>
      )}

      <form
        onSubmit={handleCreate}
        className="mt-1 flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-2.5 py-1.5 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/25"
      >
        <IconPlaylist aria-hidden stroke={1.7} className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New playlist name"
          name="playlistName"
          autoComplete="off"
          aria-label="New playlist name"
          maxLength={48}
          className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-muted-foreground/70"
        />
        <button
          type="submit"
          disabled={name.trim().length === 0}
          className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground outline-none transition-opacity disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Create
        </button>
      </form>
    </div>
  );
}
