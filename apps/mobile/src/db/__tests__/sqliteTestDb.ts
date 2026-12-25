/**
 * In-memory SQLite adapter for tests, backed by Node's built-in node:sqlite.
 * Mirrors the async SqlDatabase interface used by expo-sqlite in the app.
 */
import { DatabaseSync } from 'node:sqlite';

import { migrateDatabase } from '@/db/client/schema';
import type { SqlBindValue, SqlDatabase } from '@/db/client/sql.database';

interface NodeStatement {
  run(...params: SqlBindValue[]): { changes: number; lastInsertRowid: number };
  all(...params: SqlBindValue[]): Record<string, unknown>[];
  get(...params: SqlBindValue[]): Record<string, unknown> | undefined;
}

interface NodeDatabase {
  exec(sql: string): void;
  prepare(sql: string): NodeStatement;
  close(): void;
}

function toPlainObject<T>(row: Record<string, unknown>): T {
  return { ...row } as T;
}

export interface TestDb {
  db: SqlDatabase;
  raw: NodeDatabase;
  close(): void;
}

/** Opens a fresh in-memory database and runs migrations unless migrate is false. */
export async function openTestDatabase(options: { migrate?: boolean } = {}): Promise<TestDb> {
  const raw = new DatabaseSync(':memory:') as unknown as NodeDatabase;
  const db: SqlDatabase = {
    async execAsync(sql: string): Promise<void> {
      raw.exec(sql);
    },
    async runAsync(sql: string, params: SqlBindValue[] = []) {
      const result = raw.prepare(sql).run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },
    async getAllAsync<T>(sql: string, params: SqlBindValue[] = []): Promise<T[]> {
      return raw.prepare(sql).all(...params).map((row) => toPlainObject<T>(row));
    },
    async getFirstAsync<T>(sql: string, params: SqlBindValue[] = []): Promise<T | null> {
      const row = raw.prepare(sql).get(...params);
      return row ? toPlainObject<T>(row) : null;
    },
    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };
  if (options.migrate !== false) {
    await migrateDatabase(db);
  }
  return {
    db,
    raw,
    close() {
      raw.close();
    },
  };
}
