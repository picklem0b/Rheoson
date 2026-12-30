/** SQLite cache for artwork URL lookups, with age and size trimming helpers. */
import type { ArtworkCacheEntry } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface ArtworkCacheRow {
  cacheKey: string;
  url: string;
  provider: string;
  timestampMillis: number;
}

function rowToEntry(row: ArtworkCacheRow): ArtworkCacheEntry {
  return {
    cacheKey: row.cacheKey,
    url: row.url,
    provider: row.provider,
    timestampMillis: Number(row.timestampMillis),
  };
}

export class ArtworkCacheRepository {
  constructor(private readonly db: SqlDatabase) {}

  async getArtwork(cacheKey: string): Promise<ArtworkCacheEntry | null> {
    const row = await this.db.getFirstAsync<ArtworkCacheRow>(
      'SELECT * FROM artwork_cache WHERE cacheKey = ? LIMIT 1',
      [cacheKey],
    );
    return row ? rowToEntry(row) : null;
  }

  async upsertArtwork(entry: ArtworkCacheEntry): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO artwork_cache (cacheKey, url, provider, timestampMillis)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(cacheKey) DO UPDATE SET
         url = excluded.url,
         provider = excluded.provider,
         timestampMillis = excluded.timestampMillis`,
      [entry.cacheKey, entry.url, entry.provider, entry.timestampMillis],
    );
  }

  async newestArtwork(maxEntries: number): Promise<ArtworkCacheEntry[]> {
    const rows = await this.db.getAllAsync<ArtworkCacheRow>(
      'SELECT * FROM artwork_cache ORDER BY timestampMillis DESC LIMIT ?',
      [maxEntries],
    );
    return rows.map(rowToEntry);
  }

  async deleteArtworkOlderThan(cutoffMillis: number): Promise<void> {
    await this.db.runAsync('DELETE FROM artwork_cache WHERE timestampMillis < ?', [cutoffMillis]);
  }

  async trimArtworkToNewest(maxEntries: number): Promise<void> {
    await this.db.runAsync(
      `DELETE FROM artwork_cache
       WHERE cacheKey NOT IN
         (SELECT cacheKey FROM artwork_cache ORDER BY timestampMillis DESC LIMIT ?)`,
      [maxEntries],
    );
  }
}
