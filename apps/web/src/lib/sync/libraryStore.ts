import type { Database } from "@music/db";
import { likes, playlists, playlistTracks, users } from "@music/db";
import type { Track } from "@music/providers";
import { asc, eq } from "drizzle-orm";

import type { LibraryState, Playlist } from "../library";

type StoredTrack = Track;

/** A signed-in sync is also the moment the account row has to exist. */
async function ensureUser(db: Database, userId: string): Promise<void> {
  await db.insert(users).values({ id: userId }).onConflictDoNothing();
}

export async function loadLibrary(db: Database, userId: string): Promise<LibraryState> {
  const [likeRows, playlistRows, trackRows] = await Promise.all([
    db.select().from(likes).where(eq(likes.userId, userId)).orderBy(asc(likes.createdAt)),
    db
      .select()
      .from(playlists)
      .where(eq(playlists.userId, userId))
      .orderBy(asc(playlists.createdAtMs)),
    db
      .select()
      .from(playlistTracks)
      .innerJoin(playlists, eq(playlistTracks.playlistId, playlists.id))
      .where(eq(playlists.userId, userId))
      .orderBy(asc(playlistTracks.position)),
  ]);

  const byPlaylist = new Map<string, Track[]>();

  for (const row of trackRows) {
    const list = byPlaylist.get(row.playlist_tracks.playlistId) ?? [];

    list.push(row.playlist_tracks.track as StoredTrack);
    byPlaylist.set(row.playlist_tracks.playlistId, list);
  }

  /* Newest save first, matching how the local store prepends a like. */
  const liked = [...likeRows]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((row) => row.track as StoredTrack);

  const mapped: Playlist[] = playlistRows.map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.createdAtMs,
    tracks: byPlaylist.get(row.id) ?? [],
  }));

  return { liked, playlists: mapped };
}

export async function saveLibrary(
  db: Database,
  userId: string,
  library: LibraryState,
): Promise<void> {
  await ensureUser(db, userId);

  await db.delete(likes).where(eq(likes.userId, userId));
  await db.delete(playlists).where(eq(playlists.userId, userId));

  if (library.liked.length > 0) {
    await db.insert(likes).values(
      library.liked.map((track) => ({
        userId,
        trackId: track.id,
        provider: track.provider,
        track,
      })),
    );
  }

  const ownedPlaylists = library.playlists.filter((playlist) => playlist.name.trim().length > 0);

  for (const playlist of ownedPlaylists) {
    await db.insert(playlists).values({
      id: playlist.id,
      userId,
      name: playlist.name.slice(0, 80),
      createdAtMs: Number.isFinite(playlist.createdAt) ? playlist.createdAt : Date.now(),
    });

    if (playlist.tracks.length > 0) {
      await db.insert(playlistTracks).values(
        playlist.tracks.map((track, position) => ({
          playlistId: playlist.id,
          trackId: track.id,
          provider: track.provider,
          track,
          position,
        })),
      );
    }
  }
}
