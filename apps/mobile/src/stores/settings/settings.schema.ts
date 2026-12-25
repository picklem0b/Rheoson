/**
 * Persisted settings schema and validation for the settings key-value store.
 * Unknown versions, invalid theme names, and bad booleans fall back to defaults.
 */
import { themeNames, type ThemeName } from '@/theme/tokens/colors.tokens';

export const SETTINGS_STORAGE_VERSION = 1;

export interface PersistedSettings {
  theme: ThemeName | null;
  amoled: boolean;
  hapticsEnabled: boolean;
}

export const DEFAULT_SETTINGS: PersistedSettings = {
  theme: null,
  amoled: false,
  hapticsEnabled: true,
};

function isThemeName(value: unknown): value is ThemeName {
  return (
    typeof value === 'string' &&
    (themeNames as readonly string[]).includes(value)
  );
}

/** Validates a decoded settings object. Returns null for a wrong or missing storage version. */
export function parseStoredSettings(value: unknown): PersistedSettings | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (record.version !== SETTINGS_STORAGE_VERSION) {
    return null;
  }

  return {
    theme: isThemeName(record.theme) ? record.theme : null,
    amoled:
      typeof record.amoled === 'boolean' ? record.amoled : DEFAULT_SETTINGS.amoled,
    hapticsEnabled:
      typeof record.hapticsEnabled === 'boolean'
        ? record.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
  };
}

/** Parses stored JSON and falls back to null for missing or corrupt data. */
export function parseSettingsJson(raw: string | null): PersistedSettings | null {
  if (!raw) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  return parseStoredSettings(parsed);
}

/** Adds the schema version before writing settings to disk. */
export function serializeSettings(settings: PersistedSettings): string {
  return JSON.stringify({
    version: SETTINGS_STORAGE_VERSION,
    theme: settings.theme,
    amoled: settings.amoled,
    hapticsEnabled: settings.hapticsEnabled,
  });
}
