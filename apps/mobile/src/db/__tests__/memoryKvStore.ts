/** In-memory KeyValueStore used by tests in place of expo-sqlite kv-store. */
import type { KeyValueStore } from '@/db/cache/feed.cache';

export interface MemoryKeyValueStore extends KeyValueStore {
  values: Map<string, string>;
}

export function createMemoryKeyValueStore(
  initial: Record<string, string> = {},
): MemoryKeyValueStore {
  const values = new Map<string, string>(Object.entries(initial));
  return {
    values,
    async getItem(key: string): Promise<string | null> {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string): Promise<void> {
      values.set(key, value);
    },
    async removeItem(key: string): Promise<boolean> {
      return values.delete(key);
    },
  };
}
