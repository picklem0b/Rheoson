/** SQLite store for per-episode podcast position, duration, and completion state. */
import type { PodcastProgress } from '@/types/library/library.types';

import type { SqlDatabase } from '../client/sql.database';

interface PodcastProgressRow {
  videoId: string;
  showId: string | null;
  positionMs: number;
  durationMs: number;
  completed: number;
  updatedAtMillis: number;
}

function rowToProgress(row: PodcastProgressRow): PodcastProgress {
  return {
    videoId: row.videoId,
    showId: row.showId,
    positionMs: Number(row.positionMs),
    durationMs: Number(row.durationMs),
    completed: row.completed === 1,
    updatedAtMillis: Number(row.updatedAtMillis),
  };
}

export class PodcastProgressRepository {
  constructor(private readonly db: SqlDatabase) {}

  async getPodcastProgress(videoId: string): Promise<PodcastProgress | null> {
    const row = await this.db.getFirstAsync<PodcastProgressRow>(
      'SELECT * FROM podcast_progress WHERE videoId = ? LIMIT 1',
      [videoId],
    );
    return row ? rowToProgress(row) : null;
  }

  async listPodcastProgressForShow(showId: string): Promise<PodcastProgress[]> {
    const rows = await this.db.getAllAsync<PodcastProgressRow>(
      'SELECT * FROM podcast_progress WHERE showId = ? ORDER BY updatedAtMillis DESC',
      [showId],
    );
    return rows.map(rowToProgress);
  }

  async latestIncompletePodcastForShow(
    showId: string,
    minimumPositionMs: number,
  ): Promise<PodcastProgress | null> {
    const row = await this.db.getFirstAsync<PodcastProgressRow>(
      `SELECT * FROM podcast_progress
       WHERE showId = ? AND completed = 0 AND positionMs >= ?
       ORDER BY updatedAtMillis DESC LIMIT 1`,
      [showId, minimumPositionMs],
    );
    return row ? rowToProgress(row) : null;
  }

  async upsertPodcastProgress(progress: PodcastProgress): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO podcast_progress
        (videoId, showId, positionMs, durationMs, completed, updatedAtMillis)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(videoId) DO UPDATE SET
         showId = excluded.showId,
         positionMs = excluded.positionMs,
         durationMs = excluded.durationMs,
         completed = excluded.completed,
         updatedAtMillis = excluded.updatedAtMillis`,
      [
        progress.videoId,
        progress.showId ?? null,
        progress.positionMs,
        progress.durationMs,
        progress.completed ? 1 : 0,
        progress.updatedAtMillis,
      ],
    );
  }

  async clearPodcastProgress(): Promise<void> {
    await this.db.runAsync('DELETE FROM podcast_progress');
  }
}
