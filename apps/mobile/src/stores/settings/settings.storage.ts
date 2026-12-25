/**
 * expo-sqlite key-value adapter for user settings.
 * Keeps the storage key and JSON encoding outside the Zustand store.
 */
import Storage from 'expo-sqlite/kv-store';

import {
  parseSettingsJson,
  serializeSettings,
  type PersistedSettings,
} from './settings.schema';

export const SETTINGS_STORAGE_KEY = 'rheoson.settings.v1';

export const settingsStorage = {
  async load(): Promise<PersistedSettings | null> {
    const raw = await Storage.getItem(SETTINGS_STORAGE_KEY);
    return parseSettingsJson(raw);
  },

  async save(settings: PersistedSettings): Promise<void> {
    await Storage.setItem(SETTINGS_STORAGE_KEY, serializeSettings(settings));
  },
};
