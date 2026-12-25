/** SQLite store for tracks hidden from recommendation surfaces. */
import type { RecommendationExclusion } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface ExclusionRow {
  trackKey: string;
  excludedAtMillis: number;
  trackName: string;
  artistName: string;
}

export class ExclusionsRepository {
  constructor(private readonly db: SqlDatabase) {}

  async upsertExclusion(entry: RecommendationExclusion): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO recommendation_exclusions (trackKey, excludedAtMillis, trackName, artistName)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(trackKey) DO UPDATE SET
         excludedAtMillis = excluded.excludedAtMillis,
         trackName = excluded.trackName,
         artistName = excluded.artistName`,
      [entry.trackKey, entry.excludedAtMillis, entry.trackName, entry.artistName],
    );
  }

  async upsertExclusions(entries: RecommendationExclusion[]): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const entry of entries) {
        await this.upsertExclusion(entry);
      }
    });
  }

  async getExclusions(): Promise<RecommendationExclusion[]> {
    const rows = await this.db.getAllAsync<ExclusionRow>(
      'SELECT * FROM recommendation_exclusions ORDER BY excludedAtMillis DESC',
    );
    return rows.map((row) => ({
      trackKey: row.trackKey,
      excludedAtMillis: Number(row.excludedAtMillis),
      trackName: row.trackName,
      artistName: row.artistName,
    }));
  }

  async countExclusions(): Promise<number> {
    const row = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM recommendation_exclusions',
    );
    return Number(row?.count ?? 0);
  }

  async deleteExclusion(trackKey: string): Promise<void> {
    await this.db.runAsync('DELETE FROM recommendation_exclusions WHERE trackKey = ?', [trackKey]);
  }

  async clearExclusions(): Promise<void> {
    await this.db.runAsync('DELETE FROM recommendation_exclusions');
  }
}
