import {
  DatabaseVersionError,
  MIGRATIONS,
  SCHEMA_VERSION,
  migrateDatabase,
} from '@/db/client/schema';

import { openTestDatabase } from '../../__tests__/sqliteTestDb';

describe('database schema', () => {
  it('creates every Room-equivalent table on a fresh database', async () => {
    const testDb = await openTestDatabase();
    try {
      const tables = await testDb.db.getAllAsync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      );
      expect(tables.map((row) => row.name)).toEqual([
        'artwork_cache',
        'downloaded_tracks',
        'listening_history',
        'podcast_progress',
        'recommendation_exclusions',
        'related_graph_edges',
        'saved_playlists',
        'song_play_stats',
      ]);
      const version = await testDb.db.getFirstAsync<{ user_version: number }>(
        'PRAGMA user_version',
      );
      expect(version?.user_version).toBe(SCHEMA_VERSION);
    } finally {
      testDb.close();
    }
  });

  it('is idempotent and keeps data on a second migration', async () => {
    const testDb = await openTestDatabase();
    try {
      await testDb.db.runAsync(
        'INSERT INTO artwork_cache (cacheKey, url, provider, timestampMillis) VALUES (?, ?, ?, ?)',
        ['t:test|artist', 'https://example.com/a.jpg', 'test', 123],
      );
      await migrateDatabase(testDb.db);
      const row = await testDb.db.getFirstAsync<{ url: string }>(
        'SELECT url FROM artwork_cache WHERE cacheKey = ?',
        ['t:test|artist'],
      );
      expect(row?.url).toBe('https://example.com/a.jpg');
      expect(MIGRATIONS).toHaveLength(1);
    } finally {
      testDb.close();
    }
  });

  it('refuses a database from a newer schema version', async () => {
    const testDb = await openTestDatabase({ migrate: false });
    try {
      await testDb.db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
      await expect(migrateDatabase(testDb.db)).rejects.toBeInstanceOf(DatabaseVersionError);
    } finally {
      testDb.close();
    }
  });
});
