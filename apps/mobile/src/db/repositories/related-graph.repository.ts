/** SQLite store for related-track edges, referral counts, and edge pruning. */
import type { RelatedGraphEdge, RelatedReferralStats } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface RelatedEdgeRow {
  sourceVideoId: string;
  relatedVideoId: string;
  title: string;
  artist: string;
  album: string | null;
  artworkUrl: string | null;
  durationSeconds: number | null;
  seenCount: number;
  firstSeenAtMillis: number;
  lastSeenAtMillis: number;
}

interface ReferralStatsRow {
  relatedVideoId: string;
  sourceCount: number;
  lastSeenAtMillis: number;
}

function rowToEdge(row: RelatedEdgeRow): RelatedGraphEdge {
  return {
    sourceVideoId: row.sourceVideoId,
    relatedVideoId: row.relatedVideoId,
    title: row.title,
    artist: row.artist,
    album: row.album,
    artworkUrl: row.artworkUrl,
    durationSeconds: row.durationSeconds,
    seenCount: Number(row.seenCount),
    firstSeenAtMillis: Number(row.firstSeenAtMillis),
    lastSeenAtMillis: Number(row.lastSeenAtMillis),
  };
}

export class RelatedGraphRepository {
  constructor(private readonly db: SqlDatabase) {}

  async upsertEdges(edges: RelatedGraphEdge[]): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const edge of edges) {
        await this.db.runAsync(
          `INSERT INTO related_graph_edges
            (sourceVideoId, relatedVideoId, title, artist, album, artworkUrl, durationSeconds,
             seenCount, firstSeenAtMillis, lastSeenAtMillis)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(sourceVideoId, relatedVideoId) DO UPDATE SET
             title = excluded.title,
             artist = excluded.artist,
             album = excluded.album,
             artworkUrl = excluded.artworkUrl,
             durationSeconds = excluded.durationSeconds,
             seenCount = excluded.seenCount,
             firstSeenAtMillis = excluded.firstSeenAtMillis,
             lastSeenAtMillis = excluded.lastSeenAtMillis`,
          [
            edge.sourceVideoId,
            edge.relatedVideoId,
            edge.title,
            edge.artist,
            edge.album ?? null,
            edge.artworkUrl ?? null,
            edge.durationSeconds ?? null,
            edge.seenCount,
            edge.firstSeenAtMillis,
            edge.lastSeenAtMillis,
          ],
        );
      }
    });
  }

  async edgesFor(sourceVideoId: string, limit: number): Promise<RelatedGraphEdge[]> {
    const rows = await this.db.getAllAsync<RelatedEdgeRow>(
      `SELECT * FROM related_graph_edges WHERE sourceVideoId = ?
       ORDER BY seenCount DESC, lastSeenAtMillis DESC LIMIT ?`,
      [sourceVideoId, limit],
    );
    return rows.map(rowToEdge);
  }

  async lastSeenFor(sourceVideoId: string): Promise<number | null> {
    const row = await this.db.getFirstAsync<{ lastSeen: number | null }>(
      'SELECT MAX(lastSeenAtMillis) AS lastSeen FROM related_graph_edges WHERE sourceVideoId = ?',
      [sourceVideoId],
    );
    return row?.lastSeen == null ? null : Number(row.lastSeen);
  }

  async referralStats(relatedVideoIds: string[]): Promise<RelatedReferralStats[]> {
    if (relatedVideoIds.length === 0) {
      return [];
    }
    const placeholders = relatedVideoIds.map(() => '?').join(', ');
    const rows = await this.db.getAllAsync<ReferralStatsRow>(
      `SELECT relatedVideoId, COUNT(DISTINCT sourceVideoId) AS sourceCount,
        MAX(lastSeenAtMillis) AS lastSeenAtMillis
       FROM related_graph_edges WHERE relatedVideoId IN (${placeholders})
       GROUP BY relatedVideoId`,
      relatedVideoIds,
    );
    return rows.map((row) => ({
      relatedVideoId: row.relatedVideoId,
      sourceCount: Number(row.sourceCount),
      lastSeenAtMillis: Number(row.lastSeenAtMillis),
    }));
  }

  async topReferred(limit: number): Promise<RelatedReferralStats[]> {
    const rows = await this.db.getAllAsync<ReferralStatsRow>(
      `SELECT relatedVideoId, COUNT(DISTINCT sourceVideoId) AS sourceCount,
        MAX(lastSeenAtMillis) AS lastSeenAtMillis
       FROM related_graph_edges GROUP BY relatedVideoId
       ORDER BY sourceCount DESC, lastSeenAtMillis DESC LIMIT ?`,
      [limit],
    );
    return rows.map((row) => ({
      relatedVideoId: row.relatedVideoId,
      sourceCount: Number(row.sourceCount),
      lastSeenAtMillis: Number(row.lastSeenAtMillis),
    }));
  }

  async snapshotsFor(relatedVideoIds: string[]): Promise<RelatedGraphEdge[]> {
    if (relatedVideoIds.length === 0) {
      return [];
    }
    const placeholders = relatedVideoIds.map(() => '?').join(', ');
    const rows = await this.db.getAllAsync<RelatedEdgeRow>(
      `SELECT * FROM related_graph_edges WHERE relatedVideoId IN (${placeholders})`,
      relatedVideoIds,
    );
    return rows.map(rowToEdge);
  }

  async countEdges(): Promise<number> {
    const row = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM related_graph_edges',
    );
    return Number(row?.count ?? 0);
  }

  async pruneEdgesOlderThan(cutoffMillis: number): Promise<void> {
    await this.db.runAsync('DELETE FROM related_graph_edges WHERE lastSeenAtMillis < ?', [
      cutoffMillis,
    ]);
  }

  async trimEdgesToCap(cap: number): Promise<void> {
    await this.db.runAsync(
      `DELETE FROM related_graph_edges WHERE rowid NOT IN
        (SELECT rowid FROM related_graph_edges ORDER BY lastSeenAtMillis DESC LIMIT ?)`,
      [cap],
    );
  }
}
