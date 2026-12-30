import * as SQLite from 'expo-sqlite';

import {
  DATABASE_NAME,
  getRheosonDatabase,
  openRheosonDatabase,
  resetRheosonDatabaseForTests,
  toSqlDatabase,
} from '@/db/client/rheoson.database';

const mockNativeDatabase = {
  execAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  withTransactionAsync: jest.fn(),
};

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => mockNativeDatabase),
}));

describe('rheoson database wrapper', () => {
  beforeEach(() => {
    mockNativeDatabase.execAsync.mockReset().mockResolvedValue(undefined);
    mockNativeDatabase.runAsync
      .mockReset()
      .mockResolvedValue({ changes: 2, lastInsertRowId: 7 });
    mockNativeDatabase.getAllAsync.mockReset().mockResolvedValue([{ id: 1 }]);
    mockNativeDatabase.getFirstAsync
      .mockReset()
      .mockResolvedValue({ user_version: 1 });
    mockNativeDatabase.withTransactionAsync
      .mockReset()
      .mockImplementation(async (task: () => Promise<void>) => task());
    resetRheosonDatabaseForTests();
  });

  it('wraps the expo-sqlite async API', async () => {
    const db = toSqlDatabase(mockNativeDatabase);
    await db.execAsync('CREATE TABLE t (a)');
    expect(mockNativeDatabase.execAsync).toHaveBeenCalledWith('CREATE TABLE t (a)');

    await expect(db.runAsync('INSERT INTO t VALUES (?)', [1])).resolves.toEqual({
      changes: 2,
      lastInsertRowId: 7,
    });
    expect(mockNativeDatabase.runAsync).toHaveBeenCalledWith('INSERT INTO t VALUES (?)', [1]);

    await expect(db.getAllAsync<{ id: number }>('SELECT * FROM t', [2])).resolves.toEqual([
      { id: 1 },
    ]);
    expect(mockNativeDatabase.getAllAsync).toHaveBeenCalledWith('SELECT * FROM t', [2]);

    await expect(db.getFirstAsync<{ user_version: number }>('PRAGMA user_version')).resolves.toEqual({
      user_version: 1,
    });
    expect(mockNativeDatabase.getFirstAsync).toHaveBeenCalledWith('PRAGMA user_version', []);

    const task = jest.fn(async () => undefined);
    await db.withTransactionAsync(task);
    expect(mockNativeDatabase.withTransactionAsync).toHaveBeenCalled();
  });

  it('opens the default database and enables foreign keys', async () => {
    const db = await openRheosonDatabase();
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledWith(DATABASE_NAME);
    expect(mockNativeDatabase.execAsync).toHaveBeenCalledWith('PRAGMA foreign_keys = ON');
    expect(db).toBeDefined();
  });

  it('caches the opened database and can reset it', async () => {
    const first = await getRheosonDatabase();
    const second = await getRheosonDatabase();
    expect(second).toBe(first);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledTimes(1);

    resetRheosonDatabaseForTests();
    const third = await getRheosonDatabase();
    expect(third).not.toBe(first);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledTimes(2);
  });
});
