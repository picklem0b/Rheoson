/**
 * Manages saved playlists plus the special Liked Songs/Downloaded Songs rows.
 * Liked Songs is stored as a playlist with mode 'liked'; track edits reuse the
 * same matching rules as the rest of the library (video ID, then text).
 */
import {
  decodeStoredTracks,
  distinctSongs,
  encodeStoredTracks,
  sameSongAs,
} from '@/lib/track/track.identity';
import type { GeneratedTrack, SavedPlaylist } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

export const LIKED_SONGS_MODE = 'liked';
export const LIKED_SONGS_TITLE = 'Liked Songs';
export const LIKED_YT_SONGS_TITLE = 'Liked Yt Song';
export const LEGACY_LIKED_SONGS_TITLE = 'Liked Local Song';
export const LOCAL_SONGS_MODE = 'local';
export const LOCAL_SONGS_TITLE = 'Local songs';
export const MAX_SAVED_PLAYLISTS = 20;

interface SavedPlaylistRow {
  id: number;
  title: string;
  subtitle: string;
  mode: string;
  tracksJson: string;
  createdAtMillis: number;
  discoverSignature: string | null;
  customCoverUri: string | null;
  isPinned: number;
}

export interface SavePlaylistInput {
  title: string;
  subtitle: string;
  mode: string;
  tracks: GeneratedTrack[];
  discoverSignature?: string | null;
}

function decodeTracks(json: string): GeneratedTrack[] {
  try {
    return decodeStoredTracks(json);
  } catch {
    return [];
  }
}

function rowToPlaylist(row: SavedPlaylistRow): SavedPlaylist {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    mode: row.mode,
    tracks: decodeTracks(row.tracksJson),
    createdAtMillis: row.createdAtMillis,
    discoverSignature: row.discoverSignature,
    customCoverUri: row.customCoverUri,
    isPinned: row.isPinned === 1,
  };
}

function sameOrderedTracks(left: GeneratedTrack[], right: GeneratedTrack[]): boolean {
  return (
    left.length === right.length && left.every((track, index) => sameSongAs(track, right[index]!))
  );
}

export class PlaylistRepository {
  constructor(private readonly db: SqlDatabase) {}

  private async readAllRows(): Promise<SavedPlaylistRow[]> {
    return this.db.getAllAsync<SavedPlaylistRow>(
      'SELECT * FROM saved_playlists ORDER BY createdAtMillis DESC, id DESC',
    );
  }

  async listPlaylists(): Promise<SavedPlaylist[]> {
    return (await this.readAllRows()).map(rowToPlaylist);
  }

  async getPlaylist(id: number): Promise<SavedPlaylist | null> {
    const row = await this.db.getFirstAsync<SavedPlaylistRow>(
      'SELECT * FROM saved_playlists WHERE id = ? LIMIT 1',
      [id],
    );
    return row ? rowToPlaylist(row) : null;
  }

  async getNewestPlaylistByMode(mode: string): Promise<SavedPlaylist | null> {
    const row = await this.db.getFirstAsync<SavedPlaylistRow>(
      'SELECT * FROM saved_playlists WHERE mode = ? ORDER BY createdAtMillis DESC, id DESC LIMIT 1',
      [mode],
    );
    return row ? rowToPlaylist(row) : null;
  }

  async getLikedSongs(): Promise<SavedPlaylist | null> {
    return this.getNewestPlaylistByMode(LIKED_SONGS_MODE);
  }

  private async upsertPlaylist(
    playlist: SavedPlaylist & { companionId?: string | null },
  ): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO saved_playlists
        (id, title, subtitle, mode, tracksJson, createdAtMillis, discoverSignature, customCoverUri, isPinned, companionId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         subtitle = excluded.subtitle,
         mode = excluded.mode,
         tracksJson = excluded.tracksJson,
         createdAtMillis = excluded.createdAtMillis,
         discoverSignature = excluded.discoverSignature,
         customCoverUri = excluded.customCoverUri,
         isPinned = excluded.isPinned,
         companionId = COALESCE(excluded.companionId, saved_playlists.companionId)`,
      [
        playlist.id,
        playlist.title,
        playlist.subtitle,
        playlist.mode,
        encodeStoredTracks(playlist.tracks),
        playlist.createdAtMillis,
        playlist.discoverSignature ?? null,
        playlist.customCoverUri ?? null,
        playlist.isPinned ? 1 : 0,
        playlist.companionId ?? null,
      ],
    );
  }

  async savePlaylist(input: SavePlaylistInput): Promise<SavedPlaylist> {
    const existing = await this.listPlaylists();
    const rawTracks =
      input.mode === LIKED_SONGS_MODE ? distinctSongs(input.tracks) : input.tracks.slice();
    const duplicate = existing.find(
      (playlist) =>
        playlist.mode === input.mode &&
        playlist.title.toLowerCase() === input.title.toLowerCase() &&
        (rawTracks.length === 0 || sameOrderedTracks(playlist.tracks, rawTracks)),
    );
    if (duplicate) {
      return duplicate;
    }

    let finalTitle = input.title;
    let counter = 2;
    while (
      existing.some(
        (playlist) =>
          playlist.mode === input.mode &&
          playlist.title.toLowerCase() === finalTitle.toLowerCase(),
      )
    ) {
      finalTitle = `${input.title} ${counter}`;
      counter += 1;
    }

    const now = Date.now();
    const maxId = existing.reduce((max, playlist) => Math.max(max, playlist.id), 0);
    const playlist: SavedPlaylist = {
      id: Math.max(now, maxId + 1),
      title: finalTitle,
      subtitle: input.subtitle,
      mode: input.mode,
      tracks: rawTracks,
      createdAtMillis: now,
      discoverSignature: input.discoverSignature ?? null,
      customCoverUri: null,
      isPinned: false,
    };
    await this.upsertPlaylist(playlist);
    await this.trimGeneratedToNewest(MAX_SAVED_PLAYLISTS);
    return playlist;
  }

  async createCustomPlaylist(title: string): Promise<SavedPlaylist> {
    const cleanTitle = title.trim();
    if (cleanTitle.toLowerCase() === LIKED_SONGS_TITLE.toLowerCase()) {
      return this.ensureLikedSongs();
    }
    const playlists = await this.listPlaylists();
    const existing = playlists.find(
      (playlist) =>
        playlist.mode === 'custom' && playlist.title.toLowerCase() === cleanTitle.toLowerCase(),
    );
    if (existing) {
      return existing;
    }
    return this.savePlaylist({
      title: cleanTitle,
      subtitle: 'Custom playlist',
      mode: 'custom',
      tracks: [],
    });
  }

  async ensureLikedSongs(): Promise<SavedPlaylist> {
    const liked = await this.getLikedSongs();
    if (liked) {
      if (liked.title.toLowerCase() === LIKED_SONGS_TITLE.toLowerCase()) {
        return liked;
      }
      const renamed = { ...liked, title: LIKED_SONGS_TITLE };
      await this.upsertPlaylist(renamed);
      return renamed;
    }
    const legacy = (await this.listPlaylists()).find(
      (playlist) => playlist.title.toLowerCase() === LEGACY_LIKED_SONGS_TITLE.toLowerCase(),
    );
    if (legacy) {
      const migrated: SavedPlaylist = {
        ...legacy,
        title: LIKED_SONGS_TITLE,
        subtitle: 'Songs you like in Rheoson',
        mode: LIKED_SONGS_MODE,
        isPinned: true,
      };
      await this.upsertPlaylist(migrated);
      return migrated;
    }
    const created = await this.savePlaylist({
      title: LIKED_SONGS_TITLE,
      subtitle: 'Songs you like in Rheoson',
      mode: LIKED_SONGS_MODE,
      tracks: [],
    });
    const pinned = await this.setPinned(created.id, true);
    return pinned ?? { ...created, isPinned: true };
  }

  async renamePlaylist(id: number, title: string): Promise<SavedPlaylist | null> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return null;
    }
    const cleanTitle = title.trim();
    if (
      playlist.mode === LIKED_SONGS_MODE ||
      cleanTitle.toLowerCase() === LIKED_SONGS_TITLE.toLowerCase()
    ) {
      return playlist;
    }
    if (!cleanTitle) {
      return playlist;
    }
    const updated = { ...playlist, title: cleanTitle };
    await this.upsertPlaylist(updated);
    return updated;
  }

  async setCustomCover(id: number, uri: string | null): Promise<SavedPlaylist | null> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return null;
    }
    const clean = uri?.trim() || null;
    const updated = { ...playlist, customCoverUri: clean };
    await this.upsertPlaylist(updated);
    return updated;
  }

  async setPinned(id: number, pinned: boolean): Promise<SavedPlaylist | null> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return null;
    }
    if (playlist.isPinned === pinned) {
      return playlist;
    }
    const updated = { ...playlist, isPinned: pinned };
    await this.upsertPlaylist(updated);
    return updated;
  }

  async deletePlaylist(id: number): Promise<void> {
    await this.db.runAsync('DELETE FROM saved_playlists WHERE id = ?', [id]);
  }

  async addTrackToPlaylist(
    id: number,
    track: GeneratedTrack,
    allowDuplicate: boolean = false,
  ): Promise<boolean> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return false;
    }
    if (playlist.mode !== 'custom' && playlist.mode !== LIKED_SONGS_MODE) {
      return false;
    }
    if (
      (playlist.mode === LIKED_SONGS_MODE || !allowDuplicate) &&
      playlist.tracks.some((existing) => sameSongAs(existing, track))
    ) {
      return false;
    }
    const updated = { ...playlist, tracks: [...playlist.tracks, track] };
    await this.upsertPlaylist(updated);
    return true;
  }

  async removeTrackFromPlaylist(id: number, track: GeneratedTrack): Promise<boolean> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return false;
    }
    const index = playlist.tracks.findIndex((existing) => sameSongAs(existing, track));
    if (index < 0) {
      return false;
    }
    const tracks = playlist.tracks.filter((_, trackIndex) => trackIndex !== index);
    await this.upsertPlaylist({ ...playlist, tracks });
    return true;
  }

  async replacePlaylistTracks(
    id: number,
    tracks: GeneratedTrack[],
    expectedTracks?: GeneratedTrack[],
  ): Promise<SavedPlaylist | null> {
    const playlist = await this.getPlaylist(id);
    if (!playlist) {
      return null;
    }
    if (
      expectedTracks &&
      encodeStoredTracks(playlist.tracks) !== encodeStoredTracks(expectedTracks)
    ) {
      return null;
    }
    const updated = { ...playlist, tracks };
    const result = await this.db.runAsync(
      'UPDATE saved_playlists SET tracksJson = ? WHERE id = ? AND tracksJson = ?',
      [encodeStoredTracks(tracks), id, encodeStoredTracks(playlist.tracks)],
    );
    if (result.changes === 0) {
      return null;
    }
    return updated;
  }

  async likeTrack(track: GeneratedTrack): Promise<SavedPlaylist> {
    const liked = await this.ensureLikedSongs();
    if (!liked.tracks.some((existing) => sameSongAs(existing, track))) {
      const updated = { ...liked, tracks: [...liked.tracks, track] };
      await this.upsertPlaylist(updated);
      return updated;
    }
    return liked;
  }

  async unlikeTrack(track: GeneratedTrack): Promise<boolean> {
    const liked = await this.getLikedSongs();
    if (!liked) {
      return false;
    }
    const tracks = liked.tracks.filter((existing) => !sameSongAs(existing, track));
    if (tracks.length === liked.tracks.length) {
      return false;
    }
    await this.upsertPlaylist({ ...liked, tracks });
    return true;
  }

  async isTrackLiked(track: GeneratedTrack): Promise<boolean> {
    const liked = await this.getLikedSongs();
    return liked?.tracks.some((existing) => sameSongAs(existing, track)) ?? false;
  }

  async trimGeneratedToNewest(max: number = MAX_SAVED_PLAYLISTS): Promise<void> {
    const rows = await this.db.getAllAsync<{ id: number }>(
      "SELECT id FROM saved_playlists WHERE mode NOT IN ('custom', 'liked', 'local') AND isPinned = 0 ORDER BY createdAtMillis DESC, id DESC",
    );
    for (const row of rows.slice(Math.max(0, max))) {
      await this.db.runAsync('DELETE FROM saved_playlists WHERE id = ?', [row.id]);
    }
  }
}
