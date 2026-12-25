import { themeNames } from '@/theme/tokens/colors.tokens';
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_VERSION,
  parseSettingsJson,
  parseStoredSettings,
  serializeSettings,
} from '@/stores/settings/settings.schema';

describe('settings schema', () => {
  it('round-trips valid stored settings', () => {
    for (const theme of [...themeNames, null]) {
      const settings = {
        theme,
        amoled: true,
        hapticsEnabled: false,
      };
      expect(parseSettingsJson(serializeSettings(settings))).toEqual(settings);
    }
  });

  it('serializes the schema version', () => {
    const parsed = JSON.parse(serializeSettings(DEFAULT_SETTINGS)) as {
      version: number;
    };
    expect(parsed.version).toBe(SETTINGS_STORAGE_VERSION);
  });

  it('ignores unknown themes, invalid booleans, and other versions', () => {
    expect(
      parseStoredSettings({
        version: SETTINGS_STORAGE_VERSION,
        theme: 'neon',
        amoled: 'yes',
        hapticsEnabled: 0,
      }),
    ).toEqual(DEFAULT_SETTINGS);

    expect(
      parseStoredSettings({ version: 99, theme: 'dark', amoled: true }),
    ).toBeNull();
    expect(parseStoredSettings(null)).toBeNull();
  });

  it('returns null for missing or malformed JSON', () => {
    expect(parseSettingsJson(null)).toBeNull();
    expect(parseSettingsJson('')).toBeNull();
    expect(parseSettingsJson('{bad json')).toBeNull();
  });
});
