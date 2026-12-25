import * as SQLite from 'expo-sqlite';

import { migrateDatabase } from './schema';
import type { SqlBindValue, SqlDatabase, SqlRunResult } from './sql.database';

export const DATABASE_NAME = 'rheoson.db';

type ExpoDatabase = Pick<
  SQLite.SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync' | 'withTransactionAsync'
>;

export function toSqlDatabase(db: ExpoDatabase): SqlDatabase {
  return {
    async execAsync(sql: string): Promise<void> {
      await db.execAsync(sql);
    },
    async runAsync(sql: string, params: SqlBindValue[] = []): Promise<SqlRunResult> {
      const result = await db.runAsync(sql, params);
      return {
        changes: result.changes,
        lastInsertRowId: result.lastInsertRowId,
      };
    },
    async getAllAsync<T>(sql: string, params: SqlBindValue[] = []): Promise<T[]> {
      return db.getAllAsync<T>(sql, params);
    },
    async getFirstAsync<T>(sql: string, params: SqlBindValue[] = []): Promise<T | null> {
      return db.getFirstAsync<T>(sql, params);
    },
    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      await db.withTransactionAsync(task);
    },
  };
}

export async function openRheosonDatabase(
  name: string = DATABASE_NAME,
): Promise<SqlDatabase> {
  const native = await SQLite.openDatabaseAsync(name);
  const db = toSqlDatabase(native);
  await db.execAsync('PRAGMA foreign_keys = ON');
  await migrateDatabase(db);
  return db;
}

let databasePromise: Promise<SqlDatabase> | null = null;

export function getRheosonDatabase(): Promise<SqlDatabase> {
  if (!databasePromise) {
    databasePromise = openRheosonDatabase();
  }
  return databasePromise;
}

export function resetRheosonDatabaseForTests(): void {
  databasePromise = null;
}
