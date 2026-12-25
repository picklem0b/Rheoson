/** SQLite store for downloaded tracks, file metadata, lyrics, and size totals. */
import type { DownloadedTrack } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface DownloadedTrackRow {
  id: number;
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string | null;
  filePath: string;
  mediaStoreUri: string | null;
  fileSizeBytes: number;
  formatBadge: string;
  durationMs: number;
  bitrateKbps: number | null;
  isLossless: number;
  hasLyrics: number;
  syncedLyrics: string | null;
  plainLyrics: string | null;
  lrcFilePath: string | null;
  downloadedAtMillis: number;
}

const COLUMNS =
  'id, trackKey, title, artist, album, artworkUrl, filePath, mediaStoreUri, fileSizeBytes, ' +
  'formatBadge, durationMs, bitrateKbps, isLossless, hasLyrics, syncedLyrics, plainLyrics, ' +
  'lrcFilePath, downloadedAtMillis';

function rowToDownload(row: DownloadedTrackRow): DownloadedTrack {
  return {
    id: Number(row.id),
    trackKey: row.trackKey,
    title: row.title,
    artist: row.artist,
    album: row.album,
    artworkUrl: row.artworkUrl,
    filePath: row.filePath,
    mediaStoreUri: row.mediaStoreUri,
    fileSizeBytes: Number(row.fileSizeBytes),
    formatBadge: row.formatBadge,
    durationMs: Number(row.durationMs),
    bitrateKbps: row.bitrateKbps,
    isLossless: row.isLossless === 1,
    hasLyrics: row.hasLyrics === 1,
    syncedLyrics: row.syncedLyrics,
    plainLyrics: row.plainLyrics,
    lrcFilePath: row.lrcFilePath,
    downloadedAtMillis: Number(row.downloadedAtMillis),
  };
}

export class DownloadsRepository {
  constructor(private readonly db: SqlDatabase) {}

  async listDownloads(): Promise<DownloadedTrack[]> {
    const rows = await this.db.getAllAsync<DownloadedTrackRow>(
      `SELECT ${COLUMNS} FROM downloaded_tracks ORDER BY downloadedAtMillis DESC`,
    );
    return rows.map(rowToDownload);
  }

  async listDownloadHeaders(): Promise<DownloadedTrack[]> {
    const rows = await this.db.getAllAsync<DownloadedTrackRow>(
      `SELECT id, trackKey, title, artist, album, artworkUrl, filePath, mediaStoreUri, fileSizeBytes,
        formatBadge, durationMs, bitrateKbps, isLossless, hasLyrics, NULL AS syncedLyrics,
        NULL AS plainLyrics, lrcFilePath, downloadedAtMillis
       FROM downloaded_tracks ORDER BY downloadedAtMillis DESC`,
    );
    return rows.map(rowToDownload);
  }

  async findByTitleAndArtist(title: string, artist: string): Promise<DownloadedTrack | null> {
    const row = await this.db.getFirstAsync<DownloadedTrackRow>(
      `SELECT ${COLUMNS} FROM downloaded_tracks
       WHERE LOWER(title) = LOWER(?) AND LOWER(artist) = LOWER(?) LIMIT 1`,
      [title, artist],
    );
    return row ? rowToDownload(row) : null;
  }

  async findByTrackKey(trackKey: string): Promise<DownloadedTrack | null> {
    const row = await this.db.getFirstAsync<DownloadedTrackRow>(
      `SELECT ${COLUMNS} FROM downloaded_tracks WHERE trackKey = ? LIMIT 1`,
      [trackKey],
    );
    return row ? rowToDownload(row) : null;
  }

  async findById(id: number): Promise<DownloadedTrack | null> {
    const row = await this.db.getFirstAsync<DownloadedTrackRow>(
      `SELECT ${COLUMNS} FROM downloaded_tracks WHERE id = ? LIMIT 1`,
      [id],
    );
    return row ? rowToDownload(row) : null;
  }

  async insertDownload(track: Omit<DownloadedTrack, 'id'> & { id?: number }): Promise<number> {
    const params = [
      track.trackKey,
      track.title,
      track.artist,
      track.album,
      track.artworkUrl ?? null,
      track.filePath,
      track.mediaStoreUri ?? null,
      track.fileSizeBytes,
      track.formatBadge,
      track.durationMs,
      track.bitrateKbps ?? null,
      track.isLossless ? 1 : 0,
      track.hasLyrics ? 1 : 0,
      track.syncedLyrics ?? null,
      track.plainLyrics ?? null,
      track.lrcFilePath ?? null,
      track.downloadedAtMillis,
    ];
    if (track.id && track.id > 0) {
      const result = await this.db.runAsync(
        `INSERT OR REPLACE INTO downloaded_tracks (id, ${COLUMNS.replace(/^id, /, '')})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [track.id, ...params],
      );
      return Number(result.lastInsertRowId);
    }
    const result = await this.db.runAsync(
      `INSERT OR REPLACE INTO downloaded_tracks (${COLUMNS.replace(/^id, /, '')})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params,
    );
    return Number(result.lastInsertRowId);
  }

  async deleteDownload(id: number): Promise<void> {
    await this.db.runAsync('DELETE FROM downloaded_tracks WHERE id = ?', [id]);
  }

  async clearDownloads(): Promise<void> {
    await this.db.runAsync('DELETE FROM downloaded_tracks');
  }

  async downloadTrackKeys(): Promise<string[]> {
    const rows = await this.db.getAllAsync<{ trackKey: string }>(
      'SELECT trackKey FROM downloaded_tracks',
    );
    return rows.map((row) => row.trackKey);
  }

  async downloadCount(): Promise<number> {
    const row = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM downloaded_tracks',
    );
    return Number(row?.count ?? 0);
  }

  async totalDownloadBytes(): Promise<number> {
    const row = await this.db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(fileSizeBytes) AS total FROM downloaded_tracks',
    );
    return Number(row?.total ?? 0);
  }
}
