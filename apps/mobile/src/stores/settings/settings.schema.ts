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

export function serializeSettings(settings: PersistedSettings): string {
  return JSON.stringify({
    version: SETTINGS_STORAGE_VERSION,
    theme: settings.theme,
    amoled: settings.amoled,
    hapticsEnabled: settings.hapticsEnabled,
  });
}
