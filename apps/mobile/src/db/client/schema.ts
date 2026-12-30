/**
 * Room v17-equivalent SQLite schema and forward-only migrations.
 * Tables are created idempotently and PRAGMA user_version tracks the version.
 */
import type { SqlDatabase } from './sql.database';

export const SCHEMA_VERSION = 1;

const SCHEMA_V1 = [
  `CREATE TABLE IF NOT EXISTS artwork_cache (
    cacheKey TEXT PRIMARY KEY NOT NULL,
    url TEXT NOT NULL,
    provider TEXT NOT NULL,
    timestampMillis INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS recommendation_exclusions (
    trackKey TEXT PRIMARY KEY NOT NULL,
    excludedAtMillis INTEGER NOT NULL,
    trackName TEXT NOT NULL DEFAULT '',
    artistName TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS saved_playlists (
    id INTEGER PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    mode TEXT NOT NULL,
    tracksJson TEXT NOT NULL,
    createdAtMillis INTEGER NOT NULL,
    discoverSignature TEXT,
    customCoverUri TEXT,
    isPinned INTEGER NOT NULL DEFAULT 0,
    companionId TEXT
  )`,
  'CREATE UNIQUE INDEX IF NOT EXISTS index_saved_playlists_companionId ON saved_playlists (companionId)',
  `CREATE TABLE IF NOT EXISTS downloaded_tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    trackKey TEXT NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT NOT NULL DEFAULT '',
    artworkUrl TEXT,
    filePath TEXT NOT NULL,
    mediaStoreUri TEXT,
    fileSizeBytes INTEGER NOT NULL DEFAULT 0,
    formatBadge TEXT NOT NULL DEFAULT 'AUDIO',
    durationMs INTEGER NOT NULL DEFAULT 0,
    bitrateKbps INTEGER,
    isLossless INTEGER NOT NULL DEFAULT 0,
    hasLyrics INTEGER NOT NULL DEFAULT 0,
    syncedLyrics TEXT,
    plainLyrics TEXT,
    lrcFilePath TEXT,
    downloadedAtMillis INTEGER NOT NULL
  )`,
  'CREATE UNIQUE INDEX IF NOT EXISTS index_downloaded_tracks_trackKey ON downloaded_tracks (trackKey)',
  `CREATE TABLE IF NOT EXISTS song_play_stats (
    trackKey TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    artist TEXT NOT NULL DEFAULT '',
    videoId TEXT,
    artworkUrl TEXT,
    totalPlayTimeMs INTEGER NOT NULL DEFAULT 0,
    playCount INTEGER NOT NULL DEFAULT 0,
    skipCount INTEGER NOT NULL DEFAULT 0,
    lastPlayedAtMillis INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS listening_history (
    eventId TEXT PRIMARY KEY NOT NULL,
    trackKey TEXT NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT NOT NULL DEFAULT '',
    listenedAtMillis INTEGER NOT NULL,
    durationMs INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'local',
    sourceAccount TEXT NOT NULL DEFAULT ''
  )`,
  'CREATE INDEX IF NOT EXISTS index_listening_history_listenedAtMillis ON listening_history (listenedAtMillis)',
  'CREATE INDEX IF NOT EXISTS index_listening_history_trackKey ON listening_history (trackKey)',
  `CREATE TABLE IF NOT EXISTS related_graph_edges (
    sourceVideoId TEXT NOT NULL,
    relatedVideoId TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    artist TEXT NOT NULL DEFAULT '',
    album TEXT,
    artworkUrl TEXT,
    durationSeconds INTEGER,
    seenCount INTEGER NOT NULL DEFAULT 1,
    firstSeenAtMillis INTEGER NOT NULL,
    lastSeenAtMillis INTEGER NOT NULL,
    PRIMARY KEY (sourceVideoId, relatedVideoId)
  )`,
  'CREATE INDEX IF NOT EXISTS index_related_graph_edges_relatedVideoId ON related_graph_edges (relatedVideoId)',
  'CREATE INDEX IF NOT EXISTS index_related_graph_edges_lastSeenAtMillis ON related_graph_edges (lastSeenAtMillis)',
  `CREATE TABLE IF NOT EXISTS podcast_progress (
    videoId TEXT PRIMARY KEY NOT NULL,
    showId TEXT,
    positionMs INTEGER NOT NULL DEFAULT 0,
    durationMs INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    updatedAtMillis INTEGER NOT NULL DEFAULT 0
  )`,
  'CREATE INDEX IF NOT EXISTS index_podcast_progress_showId ON podcast_progress (showId)',
  'CREATE INDEX IF NOT EXISTS index_podcast_progress_updatedAtMillis ON podcast_progress (updatedAtMillis)',
] as const;

export interface SchemaMigration {
  version: number;
  statements: readonly string[];
}

export const MIGRATIONS: readonly SchemaMigration[] = [
  { version: 1, statements: SCHEMA_V1 },
];

/** Thrown when the database was written by a newer app version than this build supports. */
export class DatabaseVersionError extends Error {
  constructor(public readonly foundVersion: number, public readonly supportedVersion: number) {
    super(
      `Database version ${foundVersion} is newer than supported version ${supportedVersion}`,
    );
    this.name = 'DatabaseVersionError';
  }
}

/** Applies each pending migration in a transaction and rejects newer databases. */
export async function migrateDatabase(db: SqlDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version > SCHEMA_VERSION) {
    throw new DatabaseVersionError(version, SCHEMA_VERSION);
  }
  for (const migration of MIGRATIONS) {
    if (migration.version <= version) {
      continue;
    }
    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }
}
