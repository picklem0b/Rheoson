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
