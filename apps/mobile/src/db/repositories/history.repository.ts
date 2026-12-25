/**
 * SQLite listening history. Event IDs are stable hashes of source, account,
 * timestamp, and track key, so imports can skip duplicates. Inserts also fold
 * repeated plays inside the same-play window into one entry.
 */
import { sha256Hex } from '@/lib/crypto/sha256';
import { cleanScrobbleMetadata, listeningTrackKey } from '@/lib/track/track.text';
import type {
  ListeningAlbumSummary,
  ListeningHistoryEntry,
  ListeningTrackSummary,
} from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

export const SAME_PLAY_WINDOW_MS = 180_000;

export interface ScrobbleInput {
  source: string;
  account: string;
  title: string;
  artist: string;
  album: string;
  listenedAtMillis: number;
  durationMs?: number;
}

interface HistoryRow {
  eventId: string;
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  listenedAtMillis: number;
  durationMs: number;
  source: string;
  sourceAccount: string;
}

interface SummaryRow {
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  playCount: number;
  totalPlayTimeMs: number;
  lastPlayedAtMillis: number;
}

interface AlbumSummaryRow {
  album: string;
  artist: string;
  playCount: number;
}

interface TimeRow {
  totalMs: number | null;
}

export function listeningEventId(
  source: string,
  account: string,
  timestampMs: number,
  key: string,
): string {
  return sha256Hex(`${source}\u0000${account}\u0000${timestampMs}\u0000${key}`);
}

export function scrobbleListen(input: ScrobbleInput): ListeningHistoryEntry {
  const key = listeningTrackKey(input.title, input.artist);
  return {
    eventId: listeningEventId(input.source, input.account, input.listenedAtMillis, key),
    trackKey: key,
    title: input.title,
    artist: input.artist,
    album: input.album,
    listenedAtMillis: input.listenedAtMillis,
    durationMs: Math.max(0, input.durationMs ?? 0),
    source: input.source,
    sourceAccount: input.account,
  };
}

export function historyTrackKey(title: string, artist: string): string {
  const cleaned = cleanScrobbleMetadata(title, artist);
  return `${cleaned.title.trim()}|${cleaned.artist.trim()}`.toLowerCase();
}

export class HistoryRepository {
  constructor(private readonly db: SqlDatabase) {}

  async insertListens(entries: ListeningHistoryEntry[]): Promise<number> {
    let inserted = 0;
    await this.db.withTransactionAsync(async () => {
      for (const entry of entries) {
        const result = await this.db.runAsync(
          `INSERT OR IGNORE INTO listening_history
            (eventId, trackKey, title, artist, album, listenedAtMillis, durationMs, source, sourceAccount)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            entry.eventId,
            entry.trackKey,
            entry.title,
            entry.artist,
            entry.album,
            entry.listenedAtMillis,
            entry.durationMs,
            entry.source,
            entry.sourceAccount,
          ],
        );
        inserted += result.changes;
      }
    });
    return inserted;
  }

  async insertNewListens(rows: ListeningHistoryEntry[]): Promise<number> {
    const valid = rows.filter(
      (row) => row.title.trim().length > 0 && row.listenedAtMillis > 0,
    );
    if (valid.length === 0) {
      return 0;
    }
    const min = Math.min(...valid.map((row) => row.listenedAtMillis));
    const max = Math.max(...valid.map((row) => row.listenedAtMillis));
    const existing = await this.getInRange(
      min - SAME_PLAY_WINDOW_MS,
      max + SAME_PLAY_WINDOW_MS + 1,
    );
    interface Slot {
      atMs: number;
      source: string;
      absorbed: boolean;
    }
    const seen = new Map<string, Slot[]>();
    for (const row of existing) {
      const slots = seen.get(row.trackKey) ?? [];
      slots.push({ atMs: row.listenedAtMillis, source: row.source, absorbed: false });
      seen.set(row.trackKey, slots);
    }
    const fresh: ListeningHistoryEntry[] = [];
    for (const row of valid) {
      const slots = seen.get(row.trackKey) ?? [];
      if (!seen.has(row.trackKey)) {
        seen.set(row.trackKey, slots);
      }
      if (slots.some((slot) => slot.source === row.source && slot.atMs === row.listenedAtMillis)) {
        continue;
      }
      const twin = slots.find(
        (slot) =>
          !slot.absorbed &&
          slot.source !== row.source &&
          Math.abs(slot.atMs - row.listenedAtMillis) <= SAME_PLAY_WINDOW_MS,
      );
      if (twin) {
        twin.absorbed = true;
        continue;
      }
      slots.push({ atMs: row.listenedAtMillis, source: row.source, absorbed: false });
      fresh.push(row);
    }
    return fresh.length === 0 ? 0 : this.insertListens(fresh);
  }

  async getAll(): Promise<ListeningHistoryEntry[]> {
    return this.db.getAllAsync<HistoryRow>(
      'SELECT * FROM listening_history ORDER BY listenedAtMillis DESC',
    );
  }

  async getInRange(
    startInclusiveMs: number,
    endExclusiveMs: number,
  ): Promise<ListeningHistoryEntry[]> {
    return this.db.getAllAsync<HistoryRow>(
      'SELECT * FROM listening_history WHERE listenedAtMillis >= ? AND listenedAtMillis < ? ORDER BY listenedAtMillis DESC',
      [startInclusiveMs, endExclusiveMs],
    );
  }

  async findByTrackKeys(keys: string[]): Promise<ListeningHistoryEntry[]> {
    if (keys.length === 0) {
      return [];
    }
    const placeholders = keys.map(() => '?').join(', ');
    return this.db.getAllAsync<HistoryRow>(
      `SELECT * FROM listening_history WHERE trackKey IN (${placeholders}) ORDER BY listenedAtMillis DESC`,
      keys,
    );
  }

  async getAllTrackKeys(): Promise<string[]> {
    const rows = await this.db.getAllAsync<{ trackKey: string }>(
      'SELECT DISTINCT trackKey FROM listening_history',
    );
    return rows.map((row) => row.trackKey);
  }

  async getTimelineEvents(
    sinceMillis: number = 0,
    source: string | null = null,
  ): Promise<ListeningHistoryEntry[]> {
    return this.db.getAllAsync<HistoryRow>(
      `SELECT trackKey || '|' || (listenedAtMillis / 1000) AS eventId, trackKey,
        MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
        MAX(listenedAtMillis) AS listenedAtMillis, MAX(durationMs) AS durationMs,
        MAX(source) AS source, MAX(sourceAccount) AS sourceAccount
       FROM listening_history
       WHERE listenedAtMillis >= ? AND (? IS NULL OR source = ?)
       GROUP BY trackKey, listenedAtMillis / 1000
       ORDER BY listenedAtMillis DESC`,
      [sinceMillis, source, source],
    );
  }

  async getListeningTimeMs(): Promise<number> {
    const row = await this.db.getFirstAsync<TimeRow>(
      `WITH timeline AS (
         SELECT trackKey, MAX(durationMs) AS durationMs
         FROM listening_history GROUP BY trackKey, listenedAtMillis / 1000
       ), latestKnown AS (
         SELECT trackKey, MAX(listenedAtMillis) AS atMillis
         FROM listening_history WHERE durationMs > 0 GROUP BY trackKey
       ), known AS (
         SELECT history.trackKey, MAX(history.durationMs) AS durationMs
         FROM listening_history AS history JOIN latestKnown
         ON history.trackKey = latestKnown.trackKey AND history.listenedAtMillis = latestKnown.atMillis
         GROUP BY history.trackKey
       )
       SELECT COALESCE(SUM(CASE WHEN timeline.durationMs > 0 THEN timeline.durationMs
         ELSE COALESCE(known.durationMs, 210000) END), 0) AS totalMs
       FROM timeline LEFT JOIN known ON timeline.trackKey = known.trackKey`,
    );
    return Number(row?.totalMs ?? 0);
  }

  async getRecent(limit: number): Promise<ListeningHistoryEntry[]> {
    return this.db.getAllAsync<HistoryRow>(
      'SELECT * FROM listening_history ORDER BY listenedAtMillis DESC LIMIT ?',
      [limit],
    );
  }

  async getTrackSummaries(): Promise<ListeningTrackSummary[]> {
    return this.db.getAllAsync<SummaryRow>(
      `SELECT trackKey, MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
        COUNT(*) AS playCount, SUM(durationMs) AS totalPlayTimeMs,
        MAX(listenedAtMillis) AS lastPlayedAtMillis
       FROM (
         SELECT trackKey, listenedAtMillis / 1000 AS listenedSecond,
           MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
           MAX(durationMs) AS durationMs, MAX(listenedAtMillis) AS listenedAtMillis
         FROM listening_history GROUP BY trackKey, listenedSecond
       ) GROUP BY trackKey`,
    );
  }

  async getTrackSummariesSince(sinceMillis: number): Promise<ListeningTrackSummary[]> {
    return this.db.getAllAsync<SummaryRow>(
      `SELECT trackKey, MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
        COUNT(*) AS playCount, SUM(durationMs) AS totalPlayTimeMs,
        MAX(listenedAtMillis) AS lastPlayedAtMillis
       FROM (
         SELECT trackKey, listenedAtMillis / 1000 AS listenedSecond,
           MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
           MAX(durationMs) AS durationMs, MAX(listenedAtMillis) AS listenedAtMillis
         FROM listening_history WHERE listenedAtMillis >= ?
         GROUP BY trackKey, listenedSecond
       ) GROUP BY trackKey`,
      [sinceMillis],
    );
  }

  async getTrackSummariesForSource(source: string): Promise<ListeningTrackSummary[]> {
    return this.db.getAllAsync<SummaryRow>(
      `SELECT trackKey, MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
        COUNT(*) AS playCount, SUM(durationMs) AS totalPlayTimeMs,
        MAX(listenedAtMillis) AS lastPlayedAtMillis
       FROM (
         SELECT trackKey, listenedAtMillis / 1000 AS listenedSecond,
           MAX(title) AS title, MAX(artist) AS artist, MAX(album) AS album,
           MAX(durationMs) AS durationMs, MAX(listenedAtMillis) AS listenedAtMillis
         FROM listening_history WHERE source = ?
         GROUP BY trackKey, listenedSecond
       ) GROUP BY trackKey`,
      [source],
    );
  }

  async getAlbumSummaries(): Promise<ListeningAlbumSummary[]> {
    return this.db.getAllAsync<AlbumSummaryRow>(
      `SELECT MAX(album) AS album, MAX(artist) AS artist, COUNT(*) AS playCount
       FROM (
         SELECT lower(trim(album)) AS albumKey, lower(trim(artist)) AS artistKey,
           listenedAtMillis / 1000 AS listenedSecond, MAX(album) AS album, MAX(artist) AS artist
         FROM listening_history WHERE trim(album) != ''
         GROUP BY albumKey, artistKey, listenedSecond
       ) GROUP BY albumKey, artistKey`,
    );
  }

  async getAlbumSummariesForSource(source: string): Promise<ListeningAlbumSummary[]> {
    return this.db.getAllAsync<AlbumSummaryRow>(
      `SELECT MAX(album) AS album, MAX(artist) AS artist, COUNT(*) AS playCount
       FROM (
         SELECT lower(trim(album)) AS albumKey, lower(trim(artist)) AS artistKey,
           listenedAtMillis / 1000 AS listenedSecond, MAX(album) AS album, MAX(artist) AS artist
         FROM listening_history WHERE source = ? AND trim(album) != ''
         GROUP BY albumKey, artistKey, listenedSecond
       ) GROUP BY albumKey, artistKey`,
      [source],
    );
  }

  async getRecentForSource(source: string, limit: number): Promise<ListeningHistoryEntry[]> {
    return this.db.getAllAsync<HistoryRow>(
      'SELECT * FROM listening_history WHERE source = ? ORDER BY listenedAtMillis DESC LIMIT ?',
      [source, limit],
    );
  }

  async importedCount(): Promise<number> {
    const row = await this.db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) AS count FROM listening_history WHERE source = 'listenbrainz'",
    );
    return Number(row?.count ?? 0);
  }

  async clearAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM listening_history');
  }
}
