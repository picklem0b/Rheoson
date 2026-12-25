/** SQLite play statistics: play and skip counts, listening time, and date-window summaries. */
import type { SongPlayStats, SongPlayStatsSummary } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface SongPlayStatsRow {
  trackKey: string;
  title: string;
  artist: string;
  videoId: string | null;
  artworkUrl: string | null;
  totalPlayTimeMs: number;
  playCount: number;
  skipCount: number;
  lastPlayedAtMillis: number;
}

export interface RecordPlayInput {
  trackKey: string;
  title: string;
  artist: string;
  videoId?: string | null;
  artworkUrl?: string | null;
  playedMs: number;
  atMillis?: number;
  skipped?: boolean;
}

function rowToStats(row: SongPlayStatsRow): SongPlayStats {
  return {
    trackKey: row.trackKey,
    title: row.title,
    artist: row.artist,
    videoId: row.videoId,
    artworkUrl: row.artworkUrl,
    totalPlayTimeMs: Number(row.totalPlayTimeMs),
    playCount: Number(row.playCount),
    skipCount: Number(row.skipCount),
    lastPlayedAtMillis: Number(row.lastPlayedAtMillis),
  };
}

function rowToSummary(row: SongPlayStatsRow): SongPlayStatsSummary {
  return {
    trackKey: row.trackKey,
    title: row.title,
    artist: row.artist,
    videoId: row.videoId,
    artworkUrl: row.artworkUrl,
    totalPlayTimeMs: Number(row.totalPlayTimeMs),
    playCount: Number(row.playCount),
    lastPlayedAtMillis: Number(row.lastPlayedAtMillis),
  };
}

export class StatsRepository {
  constructor(private readonly db: SqlDatabase) {}

  async findStats(trackKey: string): Promise<SongPlayStats | null> {
    const row = await this.db.getFirstAsync<SongPlayStatsRow>(
      'SELECT * FROM song_play_stats WHERE trackKey = ? LIMIT 1',
      [trackKey],
    );
    return row ? rowToStats(row) : null;
  }

  async findStatsByTrackKeys(trackKeys: string[]): Promise<SongPlayStats[]> {
    if (trackKeys.length === 0) {
      return [];
    }
    const placeholders = trackKeys.map(() => '?').join(', ');
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      `SELECT * FROM song_play_stats WHERE trackKey IN (${placeholders})`,
      trackKeys,
    );
    return rows.map(rowToStats);
  }

  async upsertStats(stats: SongPlayStats): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO song_play_stats
        (trackKey, title, artist, videoId, artworkUrl, totalPlayTimeMs, playCount, skipCount, lastPlayedAtMillis)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(trackKey) DO UPDATE SET
         title = excluded.title,
         artist = excluded.artist,
         videoId = excluded.videoId,
         artworkUrl = excluded.artworkUrl,
         totalPlayTimeMs = excluded.totalPlayTimeMs,
         playCount = excluded.playCount,
         skipCount = excluded.skipCount,
         lastPlayedAtMillis = excluded.lastPlayedAtMillis`,
      [
        stats.trackKey,
        stats.title,
        stats.artist,
        stats.videoId ?? null,
        stats.artworkUrl ?? null,
        stats.totalPlayTimeMs,
        stats.playCount,
        stats.skipCount,
        stats.lastPlayedAtMillis,
      ],
    );
  }

  async recordPlay(input: RecordPlayInput): Promise<SongPlayStats> {
    const existing = await this.findStats(input.trackKey);
    const atMillis = input.atMillis ?? Date.now();
    const next: SongPlayStats = {
      trackKey: input.trackKey,
      title: input.title || existing?.title || '',
      artist: input.artist || existing?.artist || '',
      videoId: input.videoId ?? existing?.videoId ?? null,
      artworkUrl: input.artworkUrl ?? existing?.artworkUrl ?? null,
      totalPlayTimeMs: (existing?.totalPlayTimeMs ?? 0) + Math.max(0, input.playedMs),
      playCount: (existing?.playCount ?? 0) + (input.skipped ? 0 : 1),
      skipCount: (existing?.skipCount ?? 0) + (input.skipped ? 1 : 0),
      lastPlayedAtMillis: Math.max(existing?.lastPlayedAtMillis ?? 0, atMillis),
    };
    await this.upsertStats(next);
    return next;
  }

  async mostPlayedSince(sinceMillis: number, limit: number): Promise<SongPlayStats[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      'SELECT * FROM song_play_stats WHERE lastPlayedAtMillis >= ? ORDER BY totalPlayTimeMs DESC LIMIT ?',
      [sinceMillis, limit],
    );
    return rows.map(rowToStats);
  }

  async getAllSince(sinceMillis: number): Promise<SongPlayStats[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      'SELECT * FROM song_play_stats WHERE lastPlayedAtMillis >= ?',
      [sinceMillis],
    );
    return rows.map(rowToStats);
  }

  async getSummariesSince(sinceMillis: number): Promise<SongPlayStatsSummary[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      `SELECT trackKey, MAX(title) AS title, MAX(artist) AS artist,
        MAX(videoId) AS videoId, MAX(artworkUrl) AS artworkUrl,
        SUM(totalPlayTimeMs) AS totalPlayTimeMs, SUM(playCount) AS playCount,
        MAX(lastPlayedAtMillis) AS lastPlayedAtMillis
       FROM song_play_stats WHERE lastPlayedAtMillis >= ? GROUP BY trackKey`,
      [sinceMillis],
    );
    return rows.map(rowToSummary);
  }

  async recentlyPlayed(limit: number): Promise<SongPlayStats[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      'SELECT * FROM song_play_stats ORDER BY lastPlayedAtMillis DESC LIMIT ?',
      [limit],
    );
    return rows.map(rowToStats);
  }

  async getAllStats(): Promise<SongPlayStats[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      'SELECT * FROM song_play_stats',
    );
    return rows.map(rowToStats);
  }

  async getSummaries(): Promise<SongPlayStatsSummary[]> {
    const rows = await this.db.getAllAsync<SongPlayStatsRow>(
      `SELECT trackKey, MAX(title) AS title, MAX(artist) AS artist,
        MAX(videoId) AS videoId, MAX(artworkUrl) AS artworkUrl,
        SUM(totalPlayTimeMs) AS totalPlayTimeMs, SUM(playCount) AS playCount,
        MAX(lastPlayedAtMillis) AS lastPlayedAtMillis
       FROM song_play_stats GROUP BY trackKey`,
    );
    return rows.map(rowToSummary);
  }

  async clearAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM song_play_stats');
  }
}
