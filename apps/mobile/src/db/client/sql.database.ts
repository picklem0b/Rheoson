/**
 * Narrow async SQL interface shared by SQLite-backed code.
 * Repositories depend on this shape; production uses expo-sqlite and tests
 * use an in-memory node:sqlite adapter.
 */
export type SqlBindValue = string | number | null;

export interface SqlRunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface SqlDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: SqlBindValue[]): Promise<SqlRunResult>;
  getAllAsync<T>(sql: string, params?: SqlBindValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlBindValue[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
